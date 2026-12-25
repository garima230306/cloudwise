
export const SYSTEM_CONFIG = {
  targetUtilisation: 0.70,
  minimumInstances: 1,
  scaleUpDelay: 1,
  monthHours: 720,
  daysInMonth: 30,
};

export const RATE_CARD = {
  iaas: {
    small: {
      name: "Small VM",
      pricePerHour: 4,
      capacity: 100,
    },
    medium: {
      name: "Medium VM",
      pricePerHour: 8,
      capacity: 200,
    },
    large: {
      name: "Large VM",
      pricePerHour: 16,
      capacity: 400,
    },
  },

  reservedDiscount: 0.40,

  paas: {
    pricePerHour: 6,
    capacity: 150,
  },

  saas: {
    pricePerUser: 150,
  },

  storagePerGB: 2,
  transferPerGB: 5,

  onPremise: {
    hardwareCost: 240000,
    monthlyMaintenance: 3000,
    capacity: 400,
  },
};
