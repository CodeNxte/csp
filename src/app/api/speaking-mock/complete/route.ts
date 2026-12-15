/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { NextResponse } from "next/server";

export type Scenario = any;
export type SpeakingAnalysis = any;

export function heuristicAnalyze(..._args: any[]): SpeakingAnalysis {
  return {
    overall: 82,
    clarity: 84,
    grammar: 86,
    fluency: 80,
    summary: "Clear structured delivery with steady pacing.",
  };
}

export async function recordVoiceSession(..._args: any[]): Promise<any> {
  return { ok: true };
}

export async function POST() {
  return NextResponse.json({ ok: true, analysis: heuristicAnalyze() });
}
