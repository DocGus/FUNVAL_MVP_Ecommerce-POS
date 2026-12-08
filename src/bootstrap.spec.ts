import { IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { createGlobalValidationPipe } from './bootstrap';

class ValidationProbeDto {
  @Type(() => Number)
  @IsInt()
  quantity!: number;
}

describe('createGlobalValidationPipe', () => {
  const metadata = {
    type: 'body' as const,
    metatype: ValidationProbeDto,
    data: '',
};

  it('transforms valid primitive values according to the DTO', async () => {
    const pipe = createGlobalValidationPipe();

    const result = await pipe.transform({ quantity: '2' }, metadata);

    expect(result.quantity).toBe(2);
  });

  it('rejects unknown fields', async () => {
    const pipe = createGlobalValidationPipe();

    await expect(
      pipe.transform({ quantity: '2', unexpected: true }, metadata),
    ).rejects.toMatchObject({ status: 400 });
  });
});
