
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, UserRole } from '../src/generated/prisma/client';
import { hash } from 'bcryptjs';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL no está configurada');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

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

  // 4. Direcciones de los clientes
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
