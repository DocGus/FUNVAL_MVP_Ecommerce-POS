
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  UserRole,
  OrderStatus,
  OrderSource,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
  ReservationStatus,
} from '../src/generated/prisma/client';
import { hash } from 'bcryptjs';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL no está configurada');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// IDs fijos: permiten reconocer los mismos registros en cada ejecución.
const DEMO_IDS = {
  closedRegister: '11111111-1111-4111-8111-111111111111',
  openRegister: '11111111-1111-4111-8111-111111111112',
  posSale: '11111111-1111-4111-8111-111111111113',
  posSaleItem: '11111111-1111-4111-8111-111111111114',

  pendingOrder: '22222222-2222-4222-8222-222222222221',
  paidOrder: '22222222-2222-4222-8222-222222222222',
  shippingOrder: '22222222-2222-4222-8222-222222222223',
  deliveredOrder: '22222222-2222-4222-8222-222222222224',
  cancelledOrder: '22222222-2222-4222-8222-222222222225',

  pendingItem: '33333333-3333-4333-8333-333333333331',
  paidItem: '33333333-3333-4333-8333-333333333332',
  shippingItem: '33333333-3333-4333-8333-333333333333',
  deliveredItem: '33333333-3333-4333-8333-333333333334',
  cancelledItem: '33333333-3333-4333-8333-333333333335',

  pendingReservation: '44444444-4444-4444-8444-444444444441',
  cancelledReservation: '44444444-4444-4444-8444-444444444442',

  paidPayment: '55555555-5555-4555-8555-555555555551',
  shippingPayment: '55555555-5555-4555-8555-555555555552',
  deliveredPayment: '55555555-5555-4555-8555-555555555553',
  cancelledPayment: '55555555-5555-4555-8555-555555555554',
};

async function main() {
  console.log('Iniciando seed de desarrollo...');

  // 1. Usuarios
  const users = [
    {
      email: 'admin@pos.local',
      password: 'Admin123!',
      role: UserRole.ADMIN,
    },
    {
      email: 'cashier@pos.local',
      password: 'Cashier123!',
      role: UserRole.CASHIER,
    },
    {
      email: 'customer1@pos.local',
      password: 'Customer123!',
      role: UserRole.CUSTOMER,
    },
    {
      email: 'customer2@pos.local',
      password: 'Customer123!',
      role: UserRole.CUSTOMER,
    },
  ];

  const createdUsers = new Map<string, string>();

  for (const user of users) {
    let existing = await prisma.user.findUnique({
      where: { email: user.email },
    });

    if (!existing) {
      const passwordHash = await hash(user.password, 10);

      existing = await prisma.user.create({
        data: {
          email: user.email,
          passwordHash,
          role: user.role,
        },
      });

      console.log(`Usuario creado: ${user.email}`);
    } else {
      console.log(`Usuario existente, sin modificar: ${user.email}`);
    }

    createdUsers.set(user.email, existing.id);
  }

  // 2. Categorías
  const categoryData = [
    {
      name: 'Juegos de mesa',
      description:
        'Juegos educativos, recreativos y temáticos para compartir en familia.',
    },
    {
      name: 'Cuadernos para colorear y dibujar',
      description:
        'Cuadernos creativos con ilustraciones, actividades y espacios para dibujar.',
    },
    {
      name: 'Diversión en familia',
      description:
        'Tarjetas, retos y actividades para fortalecer la convivencia familiar.',
    },
  ];

  const categories = new Map<string, string>();

  for (const category of categoryData) {
    let existing = await prisma.category.findUnique({
      where: { name: category.name },
    });

    if (!existing) {
      existing = await prisma.category.create({
        data: category,
      });

      console.log(`Categoría creada: ${category.name}`);
    } else {
      console.log(`Categoría existente: ${category.name}`);
    }

    categories.set(category.name, existing.id);
  }

  // 3. Productos
  const products = [
    {
      name: 'Aventuras del Libro de Mormón',
      category: 'Juegos de mesa',
      description:
        'Juego de aventuras y preguntas inspirado en relatos del Libro de Mormón.',
      acquisitionCost: '12.00',
      salePrice: '24.99',
      stock: 20,
      isActive: true,
    },
    {
      name: 'Desafío de preguntas de las Escrituras',
      category: 'Juegos de mesa',
      description:
        'Juego de preguntas y conocimientos sobre las Escrituras para jugar en familia.',
      acquisitionCost: '8.00',
      salePrice: '16.99',
      stock: 30,
      isActive: true,
    },
    {
      name: 'Serpientes y Escaleras: Versión Misionera',
      category: 'Juegos de mesa',
      description:
        'Versión temática del clásico serpientes y escaleras con retos y situaciones inspiradas en experiencias misionales.',
      acquisitionCost: '10.00',
      salePrice: '19.99',
      stock: 15,
      isActive: true,
    },
    {
      name: 'Historias de las Escrituras para colorear',
      category: 'Cuadernos para colorear y dibujar',
      description:
        'Cuaderno infantil con ilustraciones originales inspiradas en historias de las Escrituras.',
      acquisitionCost: '3.50',
      salePrice: '8.99',
      stock: 40,
      isActive: true,
    },
    {
      name: 'Mi diario de dibujos y creatividad',
      category: 'Cuadernos para colorear y dibujar',
      description:
        'Cuaderno para dibujar, escribir ideas y desarrollar la creatividad.',
      acquisitionCost: '4.00',
      salePrice: '9.99',
      stock: 35,
      isActive: true,
    },
    {
      name: 'Cuaderno de actividades para niños',
      category: 'Cuadernos para colorear y dibujar',
      description:
        'Actividades de dibujo, coloreado, laberintos y pasatiempos infantiles.',
      acquisitionCost: '4.50',
      salePrice: '10.99',
      stock: 25,
      isActive: true,
    },
    {
      name: 'Tarjetas de preguntas familiares',
      category: 'Diversión en familia',
      description:
        'Tarjetas con preguntas para conversar, conocerse mejor y compartir experiencias.',
      acquisitionCost: '5.00',
      salePrice: '12.99',
      stock: 30,
      isActive: true,
    },
    {
      name: 'Retos y actividades para compartir',
      category: 'Diversión en familia',
      description:
        'Colección de retos y actividades recreativas para realizar en familia.',
      acquisitionCost: '6.00',
      salePrice: '14.99',
      stock: 20,
      isActive: true,
    },
    {
      name: 'Juegos de comunicación y convivencia',
      category: 'Diversión en familia',
      description:
        'Actividades para practicar la comunicación, la cooperación y la convivencia familiar.',
      acquisitionCost: '7.00',
      salePrice: '17.99',
      stock: 0,
      isActive: false,
    },
  ];

  for (const product of products) {
    const categoryId = categories.get(product.category);

    if (!categoryId) {
      throw new Error(`Categoría no encontrada: ${product.category}`);
    }

    const existing = await prisma.product.findFirst({
      where: {
        name: product.name,
        categoryId,
      },
    });

    if (existing) {
      console.log(`Producto existente, sin modificar: ${product.name}`);
      continue;
    }

    await prisma.product.create({
      data: {
        name: product.name,
        description: product.description,
        acquisitionCost: product.acquisitionCost,
        salePrice: product.salePrice,
        stock: product.stock,
        isActive: product.isActive,
        categoryId,
      },
    });

    console.log(`Producto creado: ${product.name}`);
  }

  // 4. Direcciones
  const addresses = [
    {
      email: 'customer1@pos.local',
      recipient: 'Cliente Demo Uno',
      phone: '5550000001',
      address: 'Calle de prueba 101',
      addressReference: 'Casa de desarrollo',
    },
    {
      email: 'customer2@pos.local',
      recipient: 'Cliente Demo Dos',
      phone: '5550000002',
      address: 'Avenida de prueba 202',
      addressReference: 'Departamento de desarrollo',
    },
  ];

  for (const address of addresses) {
    const userId = createdUsers.get(address.email);

    if (!userId) {
      throw new Error(`Usuario no encontrado: ${address.email}`);
    }

    const existing = await prisma.address.findFirst({
      where: {
        userId,
        address: address.address,
      },
    });

    if (existing) {
      console.log(`Dirección existente: ${address.email}`);
      continue;
    }

    await prisma.address.create({
      data: {
        userId,
        recipient: address.recipient,
        phone: address.phone,
        address: address.address,
        addressReference: address.addressReference,
      },
    });

    console.log(`Dirección creada: ${address.email}`);
  }

  // 5. Recuperar IDs reales de los productos existentes
  const productNames = [
    'Aventuras del Libro de Mormón',
    'Desafío de preguntas de las Escrituras',
    'Serpientes y Escaleras: Versión Misionera',
    'Historias de las Escrituras para colorear',
    'Mi diario de dibujos y creatividad',
    'Cuaderno de actividades para niños',
  ];

  const demoProducts = await prisma.product.findMany({
    where: { name: { in: productNames } },
  });

  const productMap = new Map(
    demoProducts.map((product) => [product.name, product]),
  );

  function getProduct(name: string) {
    const product = productMap.get(name);

    if (!product) {
      throw new Error(`Producto de demostración no encontrado: ${name}`);
    }

    if (!product.isActive) {
      throw new Error(`Producto inactivo: ${name}`);
    }

    return product;
  }

  const adminId = createdUsers.get('admin@pos.local');
  const cashierId = createdUsers.get('cashier@pos.local');
  const customer1Id = createdUsers.get('customer1@pos.local');
  const customer2Id = createdUsers.get('customer2@pos.local');

  if (!adminId || !cashierId || !customer1Id || !customer2Id) {
    throw new Error('No se pudieron recuperar todos los usuarios demo.');
  }

  const now = new Date();

  // 6. Caja cerrada y conciliada
  const closedRegisterExists = await prisma.cashRegister.findUnique({
    where: { id: DEMO_IDS.closedRegister },
  });

  if (!closedRegisterExists) {
    await prisma.$transaction(async (tx) => {
      const openingAmount = '100.00';
      const expectedCash = '124.99';

      await tx.cashRegister.create({
        data: {
          id: DEMO_IDS.closedRegister,
          openedById: adminId,
          closedById: adminId,
          openingAmount,
          closingAmount: expectedCash,
          expectedCash,
          difference: '0.00',
          openedAt: new Date(now.getTime() - 3 * 86400000),
          closedAt: new Date(now.getTime() - 2 * 86400000),
        },
      });

      const product = getProduct('Aventuras del Libro de Mormón');

      const stockUpdate = await tx.product.updateMany({
        where: {
          id: product.id,
          stock: { gte: 1 },
        },
        data: { stock: { decrement: 1 } },
      });

      if (stockUpdate.count !== 1) {
        throw new Error(
          `Stock insuficiente para venta POS: ${product.name}`,
        );
      }

      await tx.sale.create({
        data: {
          id: DEMO_IDS.posSale,
          userId: cashierId,
          cashRegisterId: DEMO_IDS.closedRegister,
          total: '24.99',
          paymentMethod: PaymentMethod.CASH,
          createdAt: new Date(now.getTime() - 2 * 86400000),
          items: {
            create: {
              id: DEMO_IDS.posSaleItem,
              productId: product.id,
              quantity: 1,
              unitPrice: '24.99',
            },
          },
        },
      });
    });

    console.log('Caja cerrada y venta POS creadas.');
  } else {
    console.log('Caja cerrada demo existente, sin modificar.');
  }

  // 7. Caja abierta
  const existingOpenRegister = await prisma.cashRegister.findFirst({
    where: { closedAt: null },
  });

  if (existingOpenRegister) {
    console.log(
      'Ya existe una caja abierta. Se conserva sin modificar.',
    );
  } else {
    const demoOpenRegisterExists = await prisma.cashRegister.findUnique({
      where: { id: DEMO_IDS.openRegister },
    });

    if (!demoOpenRegisterExists) {
      await prisma.cashRegister.create({
        data: {
          id: DEMO_IDS.openRegister,
          openedById: adminId,
          openingAmount: '100.00',
          openedAt: now,
        },
      });

      console.log('Caja abierta demo creada.');
    } else {
      console.log(
        'El registro de caja demo ya existe, sin modificar.',
      );
    }
  }

  // 8. Pedidos de demostración
  async function createDemoOrder(data: {
    id: string;
    itemId: string;
    customerId: string;
    status: OrderStatus;
    productName: string;
    quantity: number;
    unitPrice: string;
    total: string;
    daysAgo: number;
    payment?: {
      id: string;
      status: PaymentStatus;
      transactionId: string;
      failureReason?: string;
    };
    reservation?: {
      id: string;
      status: ReservationStatus;
    };
  }) {
    const existing = await prisma.order.findUnique({
      where: { id: data.id },
    });

    if (existing) {
      console.log(`Pedido demo existente: ${data.status}`);
      return;
    }

    const product = getProduct(data.productName);
    const createdAt = new Date(
      now.getTime() - data.daysAgo * 86400000,
    );

    await prisma.$transaction(async (tx) => {
      // Los pedidos pagados consumen inventario.
      // PENDING solo reserva; CANCELLED no consume stock.
      const consumesStock =
        data.status === OrderStatus.PAID ||
        data.status === OrderStatus.SHIPPING ||
        data.status === OrderStatus.DELIVERED;

      if (consumesStock) {
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: product.id,
            stock: { gte: data.quantity },
          },
          data: {
            stock: { decrement: data.quantity },
          },
        });

        if (stockUpdate.count !== 1) {
          throw new Error(
            `Stock insuficiente para pedido ${data.status}: ${product.name}`,
          );
        }
      }

      const order = await tx.order.create({
        data: {
          id: data.id,
          userId: data.customerId,
          status: data.status,
          source: OrderSource.ONLINE,
          recipient:
            data.customerId === customer1Id
              ? 'Cliente Demo Uno'
              : 'Cliente Demo Dos',
          phone:
            data.customerId === customer1Id
              ? '5550000001'
              : '5550000002',
          deliveryAddress:
            data.customerId === customer1Id
              ? 'Calle de prueba 101'
              : 'Avenida de prueba 202',
          deliveryReferences: 'Pedido de demostración FUNVAL',
          total: data.total,
          createdAt,
          items: {
            create: {
              id: data.itemId,
              productId: product.id,
              quantity: data.quantity,
              unitPrice: data.unitPrice,
            },
          },
          ...(data.payment
            ? {
                payments: {
                  create: {
                    id: data.payment.id,
                    provider: PaymentProvider.MOCKPAY,
                    method: PaymentMethod.CARD,
                    status: data.payment.status,
                    amount: data.total,
                    currency: 'USD',
                    externalTransactionId:
                      data.payment.transactionId,
                    failureReason:
                      data.payment.failureReason ?? null,
                    createdAt,
                    notificationReceivedAt: createdAt,
                  },
                },
              }
            : {}),
        },
        include: { items: true },
      });

      // Pedido pendiente: reserva activa durante 15 minutos.
      // Pedido cancelado: reserva liberada como historial.
      if (data.reservation) {
        await tx.inventoryReservation.create({
          data: {
            id: data.reservation.id,
            orderItemId: order.items[0].id,
            quantity: data.quantity,
            status: data.reservation.status,
            createdAt,
            expiresAt: new Date(
              createdAt.getTime() + 15 * 60 * 1000,
            ),
          },
        });
      }
    });

    console.log(`Pedido demo creado: ${data.status}`);
  }

  // PENDING: reserva activa, sin descuento de stock.
  await createDemoOrder({
    id: DEMO_IDS.pendingOrder,
    itemId: DEMO_IDS.pendingItem,
    customerId: customer1Id,
    status: OrderStatus.PENDING,
    productName: 'Cuaderno de actividades para niños',
    quantity: 1,
    unitPrice: '10.99',
    total: '10.99',
    daysAgo: 0,
    reservation: {
      id: DEMO_IDS.pendingReservation,
      status: ReservationStatus.ACTIVE,
    },
  });

  // PAID: pago exitoso y stock consumido.
  await createDemoOrder({
    id: DEMO_IDS.paidOrder,
    itemId: DEMO_IDS.paidItem,
    customerId: customer1Id,
    status: OrderStatus.PAID,
    productName: 'Desafío de preguntas de las Escrituras',
    quantity: 1,
    unitPrice: '16.99',
    total: '16.99',
    daysAgo: 1,
    payment: {
      id: DEMO_IDS.paidPayment,
      status: PaymentStatus.SUCCEEDED,
      transactionId: 'DEMO-SEED-PAYMENT-SUCCEEDED-001',
    },
  });

  // SHIPPING: pago exitoso y stock consumido.
  await createDemoOrder({
    id: DEMO_IDS.shippingOrder,
    itemId: DEMO_IDS.shippingItem,
    customerId: customer2Id,
    status: OrderStatus.SHIPPING,
    productName: 'Serpientes y Escaleras: Versión Misionera',
    quantity: 1,
    unitPrice: '19.99',
    total: '19.99',
    daysAgo: 2,
    payment: {
      id: DEMO_IDS.shippingPayment,
      status: PaymentStatus.SUCCEEDED,
      transactionId: 'DEMO-SEED-PAYMENT-SUCCEEDED-002',
    },
  });

  // DELIVERED: pago exitoso y stock consumido.
  await createDemoOrder({
    id: DEMO_IDS.deliveredOrder,
    itemId: DEMO_IDS.deliveredItem,
    customerId: customer2Id,
    status: OrderStatus.DELIVERED,
    productName: 'Historias de las Escrituras para colorear',
    quantity: 1,
    unitPrice: '8.99',
    total: '8.99',
    daysAgo: 5,
    payment: {
      id: DEMO_IDS.deliveredPayment,
      status: PaymentStatus.SUCCEEDED,
      transactionId: 'DEMO-SEED-PAYMENT-SUCCEEDED-003',
    },
  });

  // CANCELLED: pago fallido y reserva liberada; no consume stock.
  await createDemoOrder({
    id: DEMO_IDS.cancelledOrder,
    itemId: DEMO_IDS.cancelledItem,
    customerId: customer1Id,
    status: OrderStatus.CANCELLED,
    productName: 'Mi diario de dibujos y creatividad',
    quantity: 1,
    unitPrice: '9.99',
    total: '9.99',
    daysAgo: 3,
    payment: {
      id: DEMO_IDS.cancelledPayment,
      status: PaymentStatus.FAILED,
      transactionId: 'DEMO-SEED-PAYMENT-FAILED-001',
      failureReason: 'Pago de demostración rechazado.',
    },
    reservation: {
      id: DEMO_IDS.cancelledReservation,
      status: ReservationStatus.RELEASED,
    },
  });

  console.log('Seed de desarrollo finalizado correctamente.');
}

main()
  .catch((error) => {
    console.error('Error ejecutando el seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
