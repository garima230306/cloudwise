
import { SYSTEM_CONFIG, RATE_CARD } from "./config";

// Find the smallest VM that can handle peak traffic
function getBestVM(peakRequests) {
  const vmOptions = Object.entries(RATE_CARD.iaas);

  for (const [key, vm] of vmOptions) {
    const capacity =
      vm.capacity * SYSTEM_CONFIG.targetUtilisation;

    if (peakRequests <= capacity) {
      return { key, ...vm };
    }
  }

  return { key: "large", ...RATE_CARD.iaas.large };
}

// Calculate instances required for each hour
function calculateInstances(traffic, capacity) {
  return traffic.map((requests) => {
    return Math.max(
      SYSTEM_CONFIG.minimumInstances,
      Math.ceil(
        requests /
        (capacity * SYSTEM_CONFIG.targetUtilisation)
      )
    );
  });
}

// Main calculation function
export function calculateCloudCost(workload) {
  const {
    users,
    traffic,
    storageGB,
    dataOutGB,
    osControl = false,
    campusData = false,
  } = workload;

  // Validate input
  if (!Number.isFinite(users) || users <= 0) {
    throw new Error("Users must be a positive number.");
  }

  if (!Array.isArray(traffic) || traffic.length !== 24) {
    throw new Error("Traffic must contain exactly 24 hourly values.");
  }

  if (
    !traffic.every(
      (value) => Number.isFinite(value) && value >= 0
    )
  ) {
    throw new Error("Traffic values must be non-negative numbers.");
  }

  if (
    !Number.isFinite(storageGB) ||
    storageGB < 0 ||
    !Number.isFinite(dataOutGB) ||
    dataOutGB < 0
  ) {
    throw new Error("Storage and data transfer must be non-negative numbers.");
  }

  // Peak traffic
  const peakRequests = Math.max(...traffic);

  // Select VM
  const selectedVM = getBestVM(peakRequests);

  // IaaS calculations
  const iaasCapacity = selectedVM.capacity;
  const iaasInstances = calculateInstances(
    traffic,
    iaasCapacity
  );

  const peakInstances = Math.max(...iaasInstances);

  const iaasCompute =
    peakInstances *
    selectedVM.pricePerHour *
    SYSTEM_CONFIG.monthHours;

  const reservedCompute =
    iaasCompute * (1 - RATE_CARD.reservedDiscount);

  // PaaS calculations
  const paasInstances = calculateInstances(
    traffic,
    RATE_CARD.paas.capacity
  );

  const paasCompute =
    Math.max(...paasInstances) *
    RATE_CARD.paas.pricePerHour *
    SYSTEM_CONFIG.monthHours;

  // SaaS calculations
  const saasCompute =
    users * RATE_CARD.saas.pricePerUser;

  // Storage and data transfer
  const storageCost =
    storageGB * RATE_CARD.storagePerGB;

  const transferCost =
    dataOutGB * RATE_CARD.transferPerGB;

  // On-premise calculation
  const onPremiseCompute =
    RATE_CARD.onPremise.hardwareCost / 36 +
    RATE_CARD.onPremise.monthlyMaintenance;

  // Elasticity simulation
  let runningInstances =
    SYSTEM_CONFIG.minimumInstances;

  let elasticCompute = 0;
  let totalBreaches = 0;

  const elasticity = traffic.map((requests, hour) => {
    const requiredInstances = iaasInstances[hour];

    // Instances available at the beginning of this hour
    const availableInstances = runningInstances;

    const breached =
      requiredInstances > availableInstances;

    if (breached) {
      totalBreaches++;
    }

    // Pay for instances currently running
    elasticCompute +=
      availableInstances * selectedVM.pricePerHour;

    // New instances become available next hour
    runningInstances = requiredInstances;

    return {
      hour,
      requests,
      requiredInstances,
      availableInstances,
      breached,
    };
  });

  // Monthly scaling estimate
  elasticCompute *= SYSTEM_CONFIG.daysInMonth;

  const fixedCost =
    peakInstances *
    selectedVM.pricePerHour *
    SYSTEM_CONFIG.monthHours;

  const moneySaved =
    fixedCost - elasticCompute;

  const wastePercentage =
    fixedCost > 0
      ? ((fixedCost - elasticCompute) / fixedCost) * 100
      : 0;

  // Deployment recommendation
  let deploymentRecommendation;

  if (campusData) {
    deploymentRecommendation =
      "Private Cloud / On-Premise";
  } else if (osControl) {
    deploymentRecommendation = "IaaS";
  } else {
    deploymentRecommendation = "Public Cloud";
  }

  // Service model recommendation
  let serviceRecommendation;

  if (users >= 1000) {
    serviceRecommendation = "SaaS";
  } else if (osControl) {
    serviceRecommendation = "IaaS";
  } else {
    serviceRecommendation = "PaaS";
  }

  return {
    input: workload,

    recommendation: {
      serviceModel: serviceRecommendation,
      deploymentModel: deploymentRecommendation,
      selectedVM: selectedVM.name,
    },

    monthlyCosts: {
      iaas: {
        compute: iaasCompute,
        storage: storageCost,
        transfer: transferCost,
        total: iaasCompute + storageCost + transferCost,
      },

      reservedIaas: {
        compute: reservedCompute,
        storage: storageCost,
        transfer: transferCost,
        total: reservedCompute + storageCost + transferCost,
      },

      paas: {
        compute: paasCompute,
        storage: storageCost,
        transfer: transferCost,
        total: paasCompute + storageCost + transferCost,
      },

      saas: {
        compute: saasCompute,
        storage: storageCost,
        transfer: transferCost,
        total: saasCompute + storageCost + transferCost,
      },

      onPremise: {
        compute: onPremiseCompute,
        storage: storageCost,
        transfer: transferCost,
        total: onPremiseCompute + storageCost + transferCost,
      },
    },

    elasticity: {
      hourlyData: elasticity,
      fixedMonthlyCompute: fixedCost,
      scaledMonthlyCompute: elasticCompute,
      moneySaved,
      wastePercentage,
      slaBreachHours: totalBreaches,
    },
  };
}
