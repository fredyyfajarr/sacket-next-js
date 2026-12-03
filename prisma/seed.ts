import { PrismaClient, PromoType, OrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Sacket database...");

  // 1. Permissions
  const permissionDefs = [
    {
      key: "dashboard.view",
      label: "Lihat Dashboard & Statistik",
      module: "Dashboard",
      description: "Mengakses halaman ringkasan pendapatan dan grafik penjualan tiket",
    },
    {
      key: "events.manage",
      label: "Kelola Event Konser (CRUD)",
      module: "Events",
      description: "Membuat, melihat, mengubah, dan menghapus data event konser",
    },
    {
      key: "categories.manage",
      label: "Kelola Kategori Tiket (CRUD)",
      module: "Categories",
      description: "Membuat, mengubah harga/stok, dan menghapus kategori tiket",
    },
    {
      key: "promos.manage",
      label: "Kelola Kode Promo (CRUD)",
      module: "Promos",
      description: "Membuat, mengubah, dan menghapus kode promo diskon",
    },
    {
      key: "orders.view_all",
      label: "Lihat Semua Transaksi",
      module: "Orders",
      description: "Melihat seluruh transaksi pemesanan tiket dari semua pengguna",
    },
    {
      key: "orders.manage",
      label: "Kelola Status Transaksi",
      module: "Orders",
      description: "Mengubah status pembayaran atau membatalkan/menghapus pesanan",
    },
    {
      key: "scanner.access",
      label: "Akses QR Ticket Scanner",
      module: "Scanner",
      description: "Memindai QR Code dan melakukan check-in tiket di lokasi acara",
    },
    {
      key: "users.manage",
      label: "Kelola Pengguna (CRUD)",
      module: "Users",
      description: "Membuat, mengubah, menetapkan role, dan menghapus pengguna",
    },
    {
      key: "rbac.manage",
      label: "Kelola Role & Hak Akses (RBAC)",
      module: "RBAC",
      description: "Mengatur role dan matriks izin akses setiap role secara dinamis",
    },
    {
      key: "tickets.purchase",
      label: "Beli & Unduh E-Ticket",
      module: "Storefront",
      description: "Melakukan pemesanan tiket, checkout, dan mengunduh E-Ticket PDF",
    },
  ];

  const permissionsMap = new Map<string, number>();
  for (const perm of permissionDefs) {
    const record = await prisma.permission.upsert({
      where: { key: perm.key },
      update: {
        label: perm.label,
        module: perm.module,
        description: perm.description,
      },
      create: perm,
    });
    permissionsMap.set(perm.key, record.id);
  }

  // 2. Roles
  const adminRole = await prisma.role.upsert({
    where: { name: "admin" },
    update: {
      label: "Administrator",
      description: "Akses penuh seluruh sistem manajemen event, transaksi, pengguna, dan RBAC",
      isSystem: true,
    },
    create: {
      name: "admin",
      label: "Administrator",
      description: "Akses penuh seluruh sistem manajemen event, transaksi, pengguna, dan RBAC",
      isSystem: true,
    },
  });

  const scannerRole = await prisma.role.upsert({
    where: { name: "scanner" },
    update: {
      label: "Petugas Scanner",
      description: "Petugas gate lapangan untuk memindai QR Code dan check-in tiket peserta",
      isSystem: true,
    },
    create: {
      name: "scanner",
      label: "Petugas Scanner",
      description: "Petugas gate lapangan untuk memindai QR Code dan check-in tiket peserta",
      isSystem: true,
    },
  });

  const userRole = await prisma.role.upsert({
    where: { name: "user" },
    update: {
      label: "Pembeli (Customer)",
      description: "Pengguna umum untuk menjelajah event, membeli tiket, dan mengunduh E-Ticket",
      isSystem: true,
    },
    create: {
      name: "user",
      label: "Pembeli (Customer)",
      description: "Pengguna umum untuk menjelajah event, membeli tiket, dan mengunduh E-Ticket",
      isSystem: true,
    },
  });

  // 3. Assign Default Permissions to Roles
  const rolePermAssignments: Array<{ roleId: number; keys: string[] }> = [
    {
      roleId: adminRole.id,
      keys: permissionDefs.map((p) => p.key),
    },
    {
      roleId: scannerRole.id,
      keys: ["scanner.access", "tickets.purchase"],
    },
    {
      roleId: userRole.id,
      keys: ["tickets.purchase"],
    },
  ];

  for (const assignment of rolePermAssignments) {
    await prisma.rolePermission.deleteMany({
      where: { roleId: assignment.roleId },
    });
    await prisma.rolePermission.createMany({
      data: assignment.keys.map((key) => ({
        roleId: assignment.roleId,
        permissionId: permissionsMap.get(key)!,
      })),
    });
  }

  // 4. Demo Users (Password: password123)
  const passwordHash = await bcrypt.hash("password123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@sacket.test" },
    update: {
      name: "Admin Sacket",
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
    create: {
      name: "Admin Sacket",
      email: "admin@sacket.test",
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
  });

  const scannerUser = await prisma.user.upsert({
    where: { email: "scanner@sacket.test" },
    update: {
      name: "Petugas Gate 1",
      passwordHash,
      roleId: scannerRole.id,
      isActive: true,
    },
    create: {
      name: "Petugas Gate 1",
      email: "scanner@sacket.test",
      passwordHash,
      roleId: scannerRole.id,
      isActive: true,
    },
  });

  const regularUser = await prisma.user.upsert({
    where: { email: "user@sacket.test" },
    update: {
      name: "Fredy Customer",
      passwordHash,
      roleId: userRole.id,
      isActive: true,
    },
    create: {
      name: "Fredy Customer",
      email: "user@sacket.test",
      passwordHash,
      roleId: userRole.id,
      isActive: true,
    },
  });

  // 5. Events & Ticket Categories (Event #1 is TODAY so scanner hari-H can be tested live)
  const todayWIB = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const eventsData = [
    {
      name: "Jakarta Sonic Fest (Hari Ini)",
      slug: "jakarta-sonic-fest-2027",
      description:
        "Festival musik lintas genre terbesar di Jakarta yang menghadirkan puluhan musisi papan atas nasional dan internasional dalam 3 panggung spektakuler dengan tata suara kelas dunia.",
      location: "GBK Madya Stadium, Jakarta",
      startDate: new Date(`${todayWIB}T10:00:00+07:00`),
      endDate: new Date(`${todayWIB}T23:59:00+07:00`),
      image: "/images/event-1.jpg",
      isFeatured: true,
      categories: [
        { name: "Early Bird Festival", price: 350000, stock: 120 },
        { name: "Regular Standing", price: 500000, stock: 250 },
        { name: "VIP Lounge + Fast Track", price: 950000, stock: 60 },
      ],
    },
    {
      name: "Bandung Indie Night Vol. 5",
      slug: "bandung-indie-night-vol-5",
      description:
        "Malam penuh melodi hangat bersama band-band indie kebanggaan kota kembang di area terbuka dengan instalasi seni cahaya dan area kuliner malam.",
      location: "Eldorado Dome, Bandung",
      startDate: new Date("2027-03-06T18:30:00+07:00"),
      endDate: new Date("2027-03-06T23:00:00+07:00"),
      image: "/images/event-2.jpg",
      isFeatured: true,
      categories: [
        { name: "Presale 1", price: 175000, stock: 100 },
        { name: "Normal Festival", price: 250000, stock: 180 },
      ],
    },
    {
      name: "Senja Jazz & Soul Surabaya",
      slug: "senja-jazz-soul-surabaya",
      description:
        "Nikmati alunan saksofon, piano akustik, dan vokal soul di tepi kawasan modern Surabaya sambil menikmati suasana senja yang syahdu.",
      location: "Grand City Convention Hall, Surabaya",
      startDate: new Date("2027-03-20T17:00:00+07:00"),
      endDate: new Date("2027-03-20T22:30:00+07:00"),
      image: "/images/event-3.jpg",
      isFeatured: true,
      categories: [
        { name: "Silver Seated", price: 275000, stock: 90 },
        { name: "Gold Seated", price: 425000, stock: 70 },
        { name: "Platinum Front Row", price: 750000, stock: 30 },
      ],
    },
    {
      name: "Neon Electro Rave Bali",
      slug: "neon-electro-rave-bali",
      description:
        "Pesta musik elektronik tepi pantai dengan deretan DJ internasional, pertunjukan laser 360 derajat, dan pengalaman audio imersif hingga tengah malam.",
      location: "GWK Cultural Park, Bali",
      startDate: new Date("2027-04-10T19:00:00+07:00"),
      endDate: new Date("2027-04-11T01:00:00+07:00"),
      image: "/images/event-4.jpg",
      isFeatured: false,
      categories: [
        { name: "General Admission", price: 400000, stock: 300 },
        { name: "VIP Deck", price: 850000, stock: 80 },
      ],
    },
    {
      name: "Jogja Acoustic Harmony",
      slug: "jogja-acoustic-harmony",
      description:
        "Konser orkestra akustik berlatar suasana budaya Yogyakarta yang memadukan musik pop modern dengan sentuhan instrumen tradisional Nusantara.",
      location: "Candi Prambanan Open Air Stage, Yogyakarta",
      startDate: new Date("2027-04-24T18:00:00+07:00"),
      endDate: new Date("2027-04-24T22:00:00+07:00"),
      image: "/images/event-5.jpg",
      isFeatured: false,
      categories: [
        { name: "Tribun Timur", price: 220000, stock: 150 },
        { name: "VIP Royal", price: 550000, stock: 50 },
      ],
    },
    {
      name: "Nusantara Rock Arena",
      slug: "nusantara-rock-arena",
      description:
        "Panggung energi tinggi untuk para pecinta musik rock dan alternatif Indonesia dengan produksi tata cahaya piroteknik megah.",
      location: "ICE BSD Hall 5, Tangerang",
      startDate: new Date("2027-05-08T18:00:00+07:00"),
      endDate: new Date("2027-05-08T23:30:00+07:00"),
      image: "/images/event-6.jpg",
      isFeatured: false,
      categories: [
        { name: "Festival A (Front)", price: 450000, stock: 200 },
        { name: "Festival B", price: 300000, stock: 250 },
      ],
    },
    {
      name: "Midnight Synthwave Show",
      slug: "midnight-synthwave-show",
      description:
        "Pertunjukan retro-futuristik dengan visual neon tahun 80-an, live synthesizer, dan kolaborasi visual artist ternama.",
      location: "Livespace SCBD, Jakarta",
      startDate: new Date("2027-05-22T20:00:00+07:00"),
      endDate: new Date("2027-05-23T00:30:00+07:00"),
      image: "/images/event-7.jpg",
      isFeatured: false,
      categories: [
        { name: "Early Entry", price: 250000, stock: 100 },
        { name: "VIP Mezzanine", price: 480000, stock: 45 },
      ],
    },
    {
      name: "Semarang Pop Carnival",
      slug: "semarang-pop-carnival",
      description:
        "Karnaval musik pop keluarga dan anak muda dengan deretan bintang tamu solois populer, booth merchandise eksklusif, dan zona foto interaktif.",
      location: "Marina Convention Center, Semarang",
      startDate: new Date("2027-06-05T15:30:00+07:00"),
      endDate: new Date("2027-06-05T22:00:00+07:00"),
      image: "/images/event-8.jpg",
      isFeatured: false,
      categories: [
        { name: "Reguler", price: 190000, stock: 220 },
        { name: "VIP Meet & Greet", price: 650000, stock: 35 },
      ],
    },
    {
      name: "Medan Hip-Hop Block Party",
      slug: "medan-hiphop-block-party",
      description:
        "Gelaran musik urban hip-hop, R&B, dan street dance battle paling meriah di Sumatera Utara.",
      location: "Lapangan Merdeka Arena, Medan",
      startDate: new Date("2027-06-19T17:00:00+07:00"),
      endDate: new Date("2027-06-19T23:00:00+07:00"),
      image: "/images/event-9.jpg",
      isFeatured: false,
      categories: [
        { name: "Standing Pit", price: 180000, stock: 180 },
        { name: "VIP Stage Side", price: 390000, stock: 50 },
      ],
    },
    {
      name: "Symphony Under The Stars",
      slug: "symphony-under-the-stars",
      description:
        "Konser simfoni film & soundtrack legendaris yang dimainkan oleh 60 musisi orkestra di bawah langit terbuka.",
      location: "JIEXPO Kemayoran Theater, Jakarta",
      startDate: new Date("2027-07-03T19:00:00+07:00"),
      endDate: new Date("2027-07-03T22:00:00+07:00"),
      image: "/images/event-10.jpg",
      isFeatured: false,
      categories: [
        { name: "Balcony", price: 320000, stock: 120 },
        { name: "Orchestra Center", price: 680000, stock: 80 },
      ],
    },
    {
      name: "Makassar Coastal Beats",
      slug: "makassar-coastal-beats",
      description:
        "Festival musik tepi pantai Losari menghadirkan musisi lokal dan ibu kota dengan sajian festival kuliner laut.",
      location: "Anjungan Pantai Losari, Makassar",
      startDate: new Date("2027-07-17T16:30:00+07:00"),
      endDate: new Date("2027-07-17T22:30:00+07:00"),
      image: "/images/event-11.jpg",
      isFeatured: false,
      categories: [
        { name: "Festival Pass", price: 165000, stock: 250 },
        { name: "VIP Sunset Deck", price: 380000, stock: 65 },
      ],
    },
  ];

  const createdEvents = [];
  for (const ev of eventsData) {
    const existing = await prisma.event.findUnique({ where: { slug: ev.slug } });
    if (existing) {
      const updated = await prisma.event.update({
        where: { id: existing.id },
        data: {
          name: ev.name,
          startDate: ev.startDate,
          endDate: ev.endDate,
          image: ev.image,
          isFeatured: ev.isFeatured,
        },
        include: { ticketCategories: true },
      });
      createdEvents.push(updated);
      continue;
    }

    const created = await prisma.event.create({
      data: {
        name: ev.name,
        slug: ev.slug,
        description: ev.description,
        location: ev.location,
        startDate: ev.startDate,
        endDate: ev.endDate,
        image: ev.image,
        isFeatured: ev.isFeatured,
        ticketCategories: {
          create: ev.categories,
        },
      },
      include: { ticketCategories: true },
    });
    createdEvents.push(created);
  }

  // 6. Promo Codes
  const promosData = [
    {
      code: "HEMAT20",
      type: PromoType.percentage,
      value: 20,
      maxUses: 100,
      uses: 3,
      expiresAt: new Date("2027-12-31T23:59:59+07:00"),
      isActive: true,
    },
    {
      code: "DISKON50K",
      type: PromoType.fixed,
      value: 50000,
      maxUses: 50,
      uses: 2,
      expiresAt: new Date("2027-12-31T23:59:59+07:00"),
      isActive: true,
    },
    {
      code: "FESTIVAL15",
      type: PromoType.percentage,
      value: 15,
      maxUses: 200,
      uses: 0,
      expiresAt: new Date("2027-12-31T23:59:59+07:00"),
      isActive: true,
    },
  ];

  const promoMap = new Map<string, number>();
  for (const p of promosData) {
    const rec = await prisma.promoCode.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
    promoMap.set(p.code, rec.id);
  }

  // 7. Sample Orders & OrderItems (Only seed if orders table is empty)
  const existingOrdersCount = await prisma.order.count();
  if (existingOrdersCount === 0 && createdEvents.length >= 4) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

    const sampleOrders = [
      {
        orderNumber: "ORD-SACKET-1001",
        event: createdEvents[0],
        categoryIndex: 1,
        qty: 2,
        promoCode: "HEMAT20",
        status: OrderStatus.paid,
        paymentMethod: "QRIS Simulator",
        createdAt: daysAgo(5),
        checkedInFirst: true,
      },
      {
        orderNumber: "ORD-SACKET-1002",
        event: createdEvents[1],
        categoryIndex: 0,
        qty: 3,
        promoCode: null,
        status: OrderStatus.paid,
        paymentMethod: "BCA Virtual Account",
        createdAt: daysAgo(4),
        checkedInFirst: false,
      },
      {
        orderNumber: "ORD-SACKET-1003",
        event: createdEvents[2],
        categoryIndex: 1,
        qty: 2,
        promoCode: "DISKON50K",
        status: OrderStatus.paid,
        paymentMethod: "QRIS Simulator",
        createdAt: daysAgo(2),
        checkedInFirst: false,
      },
      {
        orderNumber: "ORD-SACKET-1004",
        event: createdEvents[0],
        categoryIndex: 2,
        qty: 1,
        promoCode: null,
        status: OrderStatus.paid,
        paymentMethod: "GoPay / E-Wallet",
        createdAt: daysAgo(1),
        checkedInFirst: false,
      },
      {
        orderNumber: "ORD-SACKET-1005",
        event: createdEvents[3],
        categoryIndex: 0,
        qty: 2,
        promoCode: null,
        status: OrderStatus.pending,
        paymentMethod: null,
        createdAt: daysAgo(0),
        checkedInFirst: false,
      },
    ];

    for (const s of sampleOrders) {
      const cat = s.event.ticketCategories[s.categoryIndex] || s.event.ticketCategories[0];
      const subtotal = cat.price * s.qty;
      let discountAmount = 0;
      let promoCodeId: number | null = null;
      if (s.promoCode === "HEMAT20") {
        discountAmount = Math.round(subtotal * 0.2);
        promoCodeId = promoMap.get("HEMAT20") ?? null;
      } else if (s.promoCode === "DISKON50K") {
        discountAmount = 50000;
        promoCodeId = promoMap.get("DISKON50K") ?? null;
      }
      const totalPrice = Math.max(0, subtotal - discountAmount);

      const createdOrder = await prisma.order.create({
        data: {
          userId: regularUser.id,
          eventId: s.event.id,
          promoCodeId,
          orderNumber: s.orderNumber,
          customerName: regularUser.name,
          customerEmail: regularUser.email,
          subtotal,
          discountAmount,
          totalPrice,
          status: s.status,
          paymentMethod: s.paymentMethod,
          paidAt: s.status === OrderStatus.paid ? s.createdAt : null,
          createdAt: s.createdAt,
        },
      });

      if (s.status === OrderStatus.paid) {
        for (let i = 0; i < s.qty; i++) {
          await prisma.orderItem.create({
            data: {
              orderId: createdOrder.id,
              ticketCategoryId: cat.id,
              quantity: 1,
              price: cat.price,
              uniqueCode: `TCK-${createdOrder.id}-${i + 1}-${1000 + i * 137}`,
              checkedInAt: s.checkedInFirst && i === 0 ? daysAgo(0) : null,
              checkedInById: s.checkedInFirst && i === 0 ? scannerUser.id : null,
            },
          });
        }
      }
    }
  }

  console.log("Sacket seeding completed!");
  console.log(`Admin: ${adminUser.email} / password123`);
  console.log(`Scanner: ${scannerUser.email} / password123`);
  console.log(`User: ${regularUser.email} / password123`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
