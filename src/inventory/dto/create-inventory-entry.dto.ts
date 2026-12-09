
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsUUID, Min } from 'class-validator';

export class CreateInventoryEntryDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'UUID del producto que recibirá existencias.',
  })
  @IsUUID()
  productId!: string;

  @ApiProperty({
    example: 15,
    description: 'Cantidad de unidades que ingresan al inventario.',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  quantity!: number;
}
