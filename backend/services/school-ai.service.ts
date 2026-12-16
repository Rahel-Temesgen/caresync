import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.module';

@Injectable()
export class SchoolAiService {
  constructor(private readonly prisma: PrismaService) {}

  async generate(userId: string, purpose: 'student-learning-assistant' | 'teacher-progress-feedback', instructions: string, context: string, sourceRecordIds: string[]) {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    const model = process.env.OPENAI_MODEL?.trim();
    if (!apiKey || !model) throw new ServiceUnavailableException('AI is not configured. Set OPENAI_API_KEY and OPENAI_MODEL in backend/.env.');
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ model, instructions, input: context, max_output_tokens: 700 }),
    }).catch(() => { throw new BadGatewayException('The AI service could not be reached. Please try again later.'); });
    if (!response.ok) throw new BadGatewayException('The AI service could not complete this request. Please try again later.');
    const payload: unknown = await response.json().catch(() => null);
    const output = payload && typeof payload === 'object' && 'output_text' in payload ? payload.output_text : undefined;
    if (typeof output !== 'string' || !output.trim()) throw new BadGatewayException('The AI service returned no usable text. Please try again later.');
    await this.prisma.aiGenerationRecord.create({ data: {
      userId, purpose, provider: 'OpenAI', model,
      sourceRecordIds, outputSummary: output.trim().slice(0, 4000), reviewStatus: 'PENDING',
    } });
    return { text: output.trim(), reviewRequired: purpose === 'teacher-progress-feedback' };
  }
}
