import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const categories = [
  { name: "Makanan Berat", slug: "makanan-berat", description: "Hidangan utama khas Banten" },
  { name: "Kue Tradisional", slug: "kue-tradisional", description: "Jajanan dan kue khas daerah" },
  { name: "Minuman", slug: "minuman", description: "Minuman tradisional Banten" },
  { name: "Sambal & Bumbu", slug: "sambal-bumbu", description: "Pelengkap dan bumbu khas" },
  { name: "Camilan", slug: "camilan", description: "Cemilan ringan khas Banten" },
];

const regions = [
  { name: "Kota Serang", slug: "kota-serang", type: "kota" },
  { name: "Kabupaten Serang", slug: "kabupaten-serang", type: "kabupaten" },
  { name: "Kota Cilegon", slug: "kota-cilegon", type: "kota" },
  { name: "Kabupaten Pandeglang", slug: "kabupaten-pandeglang", type: "kabupaten" },
  { name: "Kabupaten Lebak", slug: "kabupaten-lebak", type: "kabupaten" },
  { name: "Kabupaten Tangerang", slug: "kabupaten-tangerang", type: "kabupaten" },
  { name: "Kota Tangerang", slug: "kota-tangerang", type: "kota" },
  { name: "Kota Tangerang Selatan", slug: "kota-tangerang-selatan", type: "kota" },
];

const img = (seed: string) =>
  `https://images.unsplash.com/${seed}?auto=format&fit=crop&w=1200&q=80`;

const culinary = [
  {
    name: "Sate Bandeng", slug: "sate-bandeng",
    description: "Sate khas Banten yang terbuat dari ikan bandeng yang dibumbui dan dipanggang dalam bambu atau daun pisang, menghasilkan cita rasa gurih yang unik.",
    history: "Sate Bandeng merupakan kuliner khas Banten yang konon berasal dari masa Kesultanan Banten.",
    originStory: "Dahulu, sate bandeng dibuat oleh masyarakat pesisir Banten sebagai hidangan istimewa untuk tamu kehormatan.",
    categorySlug: "makanan-berat", regionSlug: "kota-serang", isFeatured: true,
    image: img("photo-1544025162-d76694265947"),
  },
  {
    name: "Rabeg", slug: "rabeg",
    description: "Olahan daging kambing berkuah kental dengan bumbu rempah khas, disajikan bersama nasi atau lontong.",
    history: "Rabeg telah lama menjadi hidangan tradisional masyarakat Banten.",
    originStory: "Rabeg awalnya disajikan pada acara adat dan keagamaan di Banten.",
    categorySlug: "makanan-berat", regionSlug: "kota-serang", isFeatured: true,
    image: img("photo-1574484284002-952d92456975"),
  },
  {
    name: "Kue Cucur", slug: "kue-cucur",
    description: "Kue tradisional berbahan tepung beras dan gula merah dengan bentuk khas seperti bunga dan rasa manis legit.",
    history: "Kue cucur telah ada sejak lama dan menjadi bagian dari jajanan pasar tradisional Banten.",
    originStory: "Kue cucur biasa disajikan saat acara syukuran dan hajatan masyarakat Banten.",
    categorySlug: "kue-tradisional", regionSlug: "kabupaten-pandeglang", isFeatured: true,
    image: img("photo-1551024506-0bccd828d307"),
  },
  {
    name: "Emping Melinjo", slug: "emping-melinjo",
    description: "Camilan dari biji melinjo yang dipipihkan dan digoreng, renyah dan gurih.",
    history: "Emping melinjo adalah camilan tradisional yang banyak diproduksi di Pandeglang.",
    originStory: "Masyarakat Pandeglang menjadikan emping melinjo sebagai komoditas unggulan.",
    categorySlug: "camilan", regionSlug: "kabupaten-pandeglang", isFeatured: false,
    image: img("photo-1599909533733-2f1f1c4e0b5f"),
  },
  {
    name: "Sambal Oncom", slug: "sambal-oncom",
    description: "Sambal khas berbahan dasar oncom yang difermentasi, dengan cita rasa gurih dan pedas yang khas.",
    history: "Sambal oncom merupakan hasil akulturasi budaya Tionghoa dan Sunda-Banten.",
    originStory: "Sambal oncom populer di wilayah Tangerang sebagai pelengkap makanan sehari-hari.",
    categorySlug: "sambal-bumbu", regionSlug: "kota-tangerang", isFeatured: false,
    image: img("photo-1565299624946-b28f40a0ae38"),
  },
  {
    name: "Angeun Lada", slug: "angeun-lada",
    description: "Sayur berkuah pedas khas Banten yang dimasak dengan bumbu rempah dan cabai, cocok disantap dengan nasi hangat.",
    history: "Angeun Lada adalah sayur tradisional yang sering muncul di meja makan keluarga Banten.",
    originStory: "Kuliner ini lahir dari tradisi bercocok tanam masyarakat pedesaan Banten.",
    categorySlug: "makanan-berat", regionSlug: "kabupaten-lebak", isFeatured: false,
    image: img("photo-1547592180-85f173990554"),
  },
  {
    name: "Kue Pasung", slug: "kue-pasung",
    description: "Kue tradisional berbahan tepung beras dan gula merah yang dikukus dalam cetakan daun pisang berbentuk kerucut.",
    history: "Kue Pasung merupakan salah satu kue tradisional Banten yang mulai jarang ditemukan.",
    originStory: "Kue pasung biasa dibuat untuk acara selamatan dan syukuran warga Banten.",
    categorySlug: "kue-tradisional", regionSlug: "kabupaten-serang", isFeatured: true,
    image: img("photo-1509440159596-0249088772ff"),
  },
  {
    name: "Menjeng", slug: "menjeng",
    description: "Camilan gurih dari parutan kelapa, ikan asin, dan tepung, dibentuk lonjong lalu digoreng.",
    history: "Menjeng merupakan jajanan khas Cilegon yang populer di kalangan masyarakat pesisir.",
    originStory: "Menjeng awalnya dibuat oleh nelayan Cilegon sebagai bekal melaut.",
    categorySlug: "camilan", regionSlug: "kota-cilegon", isFeatured: false,
    image: img("photo-1565958011703-44f9829ba187"),
  },
  {
    name: "Jojorong", slug: "jojorong",
    description: "Kue basah berwarna hijau dari tepung beras dan pandan, disajikan dengan kuah santan dan gula merah.",
    history: "Jojorong adalah kue tradisional yang sering disajikan saat bulan Ramadan di Banten.",
    originStory: "Jojorong mulai dikenal masyarakat Banten melalui tradisi pasar rakyat.",
    categorySlug: "kue-tradisional", regionSlug: "kabupaten-lebak", isFeatured: false,
    image: img("photo-1488477181946-6428a0291777"),
  },
  {
    name: "Es Cendol Banten", slug: "es-cendol-banten",
    description: "Minuman segar berbahan cendol, santan, dan gula merah khas dengan aroma pandan yang harum.",
    history: "Es cendol telah menjadi minuman favorit masyarakat Banten saat cuaca panas.",
    originStory: "Es cendol di Banten memiliki ciri khas karena penggunaan gula aren lokal.",
    categorySlug: "minuman", regionSlug: "kota-tangerang-selatan", isFeatured: false,
    image: img("photo-1541658016709-82535e94bc69"),
  },
];

async function main() {
  console.log("🌱 Mulai seeding...");

  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }
  console.log(`✅ ${categories.length} kategori`);

  for (const r of regions) {
    await prisma.region.upsert({ where: { slug: r.slug }, update: {}, create: r });
  }
  console.log(`✅ ${regions.length} wilayah`);

  // Buat Role lebih awal agar tersedia sebelum proses seed kuliner.
  const superAdminRole = await prisma.role.upsert({
    where: { name: "SUPER_ADMIN" },
    update: {},
    create: { name: "SUPER_ADMIN" },
  });

  const userRole = await prisma.role.upsert({
    where: { name: "USER" },
    update: {},
    create: { name: "USER" },
  });
  console.log(`✅ 2 Role (SUPER_ADMIN, USER)`);

  for (const c of culinary) {
    const category = await prisma.category.findUnique({ where: { slug: c.categorySlug } });
    const region = await prisma.region.findUnique({ where: { slug: c.regionSlug } });
    if (!category || !region) continue;

    await prisma.culinaryItem.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        name: c.name, slug: c.slug, description: c.description,
        history: c.history, originStory: c.originStory,
        imageUrl: c.image, isFeatured: c.isFeatured,
        status: "PUBLISHED",
        categoryId: category.id, regionId: region.id,
      },
    });
  }
  console.log(`✅ ${culinary.length} kuliner`);


  const hashedPassword = await bcrypt.hash("rahasia123", 10);

  await prisma.user.upsert({
    where: { email: "admin@rasabanten.com" },
    update: {},
    create: {
      name: "Super Admin",
      email: "admin@rasabanten.com",
      passwordHash: hashedPassword,
      roleId: superAdminRole.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "user@rasabanten.com" },
    update: {},
    create: {
      name: "Kontributor Banten",
      email: "user@rasabanten.com",
      passwordHash: hashedPassword,
      roleId: userRole.id,
    },
  });
  console.log(`✅ 2 Akun Pengguna`);

  const menus = [
    { label: "Beranda", path: "/", order: 1 },
    { label: "Katalog", path: "/katalog", order: 2 },
    { label: "Tentang", path: "/tentang", order: 3 },
  ];


for (const m of menus) {
  const existingMenu = await prisma.menuItem.findFirst({
    where: {
      label: m.label,
      parentId: null,
    },
  });

  if (!existingMenu) {
    await prisma.menuItem.create({
      data: m,
    });
  }
}
  console.log(`✅ ${menus.length} menu header`);

  // TAMBAHAN: Seed Halaman
  const pages = [
    {
      title: "Tentang RASA BANTEN",
      slug: "tentang",
      content: `<p><strong>RASA BANTEN</strong> adalah sebuah platform katalog digital yang didedikasikan untuk mendokumentasikan, memperkenalkan, dan melestarikan kekayaan makanan serta kue tradisional khas Provinsi Banten.</p>
      <p>Kami percaya bahwa kuliner bukan sekadar makanan, melainkan bagian dari identitas budaya dan warisan leluhur yang harus dijaga.</p>`
    },
  ];

  for (const p of pages) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: p,
    });
  }
  console.log(`✅ ${pages.length} halaman dinamis`);

  console.log("🎉 Selesai!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());