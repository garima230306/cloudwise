
import { NextResponse } from "next/server";
import { calculateCloudCost } from "@/lib/estimator";

export async function POST(request) {
  try {
    const workload = await request.json();

    const result = calculateCloudCost(workload);

    return NextResponse.json({
      success: true,
      message: "Cloud cost calculated successfully",
      data: result,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Something went wrong",
      },
      { status: 400 }
    );
  }
}
