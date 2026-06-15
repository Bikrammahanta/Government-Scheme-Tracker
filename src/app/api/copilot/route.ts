import { NextRequest, NextResponse } from 'next/server';
import { getCopilotResponse } from '@/lib/claude';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, opportunity, profile, matchResult, chatHistory } = body;

    // Validate body parameters
    if (!message || !opportunity || !profile || !matchResult) {
      return NextResponse.json(
        { error: 'Missing required parameters in request body' },
        { status: 400 }
      );
    }

    const reply = await getCopilotResponse({
      message,
      opportunity,
      profile,
      matchResult,
      chatHistory: chatHistory || []
    });

    return NextResponse.json({ reply });
  } catch (error) {
    console.error('API Error in /api/copilot route:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal Server Error';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
