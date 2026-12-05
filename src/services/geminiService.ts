/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { InspectionData } from "../types";

export const extractInspectionData = async (input: string | { mimeType: string; data: string }): Promise<Partial<InspectionData>> => {
  try {
    const response = await fetch("/api/extract", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ input }),
    });

    if (!response.ok) {
      throw new Error(`Failed to extract data: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    return {};
  }
};
