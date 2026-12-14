const prisma = require('../prisma');

const records = [
  { title: 'Bendero', artist: 'Moha La Squale', genre: 'Rap', year: 2018, condition: 'NM', price: 30 },
  { title: '19', artist: 'MHD', genre: 'Afro trap', year: 2018, condition: 'VG+', price: 35 },
  { title: 'VII', artist: 'Koba LaD', genre: 'Rap', year: 2018, condition: 'VG', price: 28 },
  { title: 'La vie avant la mort', artist: 'Rohff', genre: 'Rap', year: 2001, condition: 'NM', price: 60 },
  { title: 'Pochon bleu', artist: 'Naps', genre: 'Rap', year: 2017, condition: 'VG+', price: 40 },
  { title: 'Pure', artist: 'Maes', genre: 'Rap', year: 2018, condition: 'NM', price: 32 },
  { title: 'Neverland', artist: 'RK', genre: 'Rap', year: 2020, condition: 'VG', price: 22 },
  { title: 'Yeux disent', artist: 'Lomepal', genre: 'Rap', year: 2019, condition: 'VG', price: 24}
];

async function main() {
  const seller = await prisma.user.findFirst();
  if (!seller) throw new Error('Crée d\'abord un utilisateur (npx prisma studio)');

  await prisma.record.createMany({
    data: records.map((r) => ({ ...r, sellerId: seller.idUser })),
  });
  console.log(`${records.length} annonces créées`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());