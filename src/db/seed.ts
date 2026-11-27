import "dotenv/config";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import {
  addresses, announcements, auditLogs, businessProfiles, buyerProfiles, categories, conversations,
  deliveries, disputes, educationalResources, farmerProfiles, farms, harvestForecasts, harvestInterests,
  inventory, marketPrices, messages, notifications, orderItems, orders, payments, productImages,
  products, quotationItems, quotationOffers, quotations, reports, reviews, searchEvents, sessions, users,
  verificationDocuments, verificationTokens,
} from "@/db/schema";

const password = process.env.DEMO_ACCOUNT_PASSWORD || "AniDemo2026!";
const day = (offset: number) => new Date(Date.now() + offset * 86400000);
const date = (offset: number) => day(offset).toISOString().slice(0, 10);
const money = (n: number) => n.toFixed(2);

async function seed() {
  console.log("Resetting and seeding explicitly fictional AniConnect demo data…");
  await db.execute(sql`truncate table ${sql.raw([
    "audit_logs","search_events","announcements","educational_resources","disputes","reports","verification_documents",
    "harvest_interests","harvest_forecasts","market_prices","reviews","notifications","messages","conversations",
    "quotation_offers","quotation_items","quotations","deliveries","payments","order_items","orders","inventory",
    "product_images","products","product_categories","farms","addresses","business_profiles","buyer_profiles",
    "farmer_profiles","verification_tokens","sessions","users",
  ].join(","))} restart identity cascade`);

  const hash = await bcrypt.hash(password, 12);
  async function user(name: string, email: string, role: string) {
    const [row] = await db.insert(users).values({ name, email, role, passwordHash: hash, isDemo: true, emailVerifiedAt: day(-30), phone: "+63 917 000 0000" }).returning();
    if (role === "buyer") await db.insert(buyerProfiles).values({ userId: row.id, defaultAddress: "Jaro, Iloilo City, Iloilo" });
    return row;
  }
  async function farmer(name: string, email: string, farmName: string, bio: string, verified = true) {
    const row = await user(name, email, "farmer");
    await db.insert(farmerProfiles).values({ userId: row.id, farmName, bio, verificationStatus: verified ? "verified" : "pending", isDemo: true, rating: verified ? "4.80" : "0", ratingCount: verified ? 12 : 0 });
    return row;
  }
  const admin = await user("Mara Dimaculangan (Demo Admin)", "admin@aniconnect.demo", "admin");
  const katrina = await user("Katrina Yulo (Demo Buyer)", "buyer@aniconnect.demo", "buyer");
  const paolo = await user("Paolo Ganzon (Demo Buyer)", "paolo@aniconnect.demo", "buyer");
  const bistro = await user("Ana Ledesma (Demo Business)", "business@aniconnect.demo", "business");
  await db.insert(businessProfiles).values({ userId: bistro.id, businessName: "Bistro Magsaysay (Fictional)", businessType: "restaurant", verificationStatus: "verified", address: "Magsaysay Village, La Paz, Iloilo City", permitNumber: "DEMO-NOT-A-PERMIT", isDemo: true });

  const rosa = await farmer("Rosa Villanueva (Demo Farmer)", "rosa@aniconnect.demo", "Villanueva Family Rice Farm", "A fictional smallholder profile representing a family rice operation in Alimodian. Demo verification is not a real certification.");
  const miguel = await farmer("Miguel Jalandoni (Demo Farmer)", "miguel@aniconnect.demo", "Bucari Highland Greens", "Fictional highland growers focused on careful sorting and morning harvests in Leon.");
  const nanding = await farmer("Fernando ‘Nanding’ Soriano (Demo Farmer)", "nanding@aniconnect.demo", "Soriano Lowland Farm", "A fictional intercropping farm in Oton, created to demonstrate direct household ordering.");
  const liezel = await farmer("Liezel Grace Pama (Demo Farmer)", "liezel@aniconnect.demo", "Pama Coastal Harvests", "Fictional fruit and root-crop producer profile for the Dumangas area.");
  const roberto = await farmer("Roberto Gallo (Demo Farmer)", "roberto@aniconnect.demo", "Gallo Agri Collective", "A fictional collective listing bulk staples for restaurant and retail quotation workflows.");
  const eden = await farmer("Eden Palabrica (Demo Farmer)", "eden@aniconnect.demo", "Palabrica Learning Farm", "A fictional pending-verification farmer used to test document review.", false);

  async function farm(farmerId: string, name: string, municipality: string, barangay: string, lat: number, lng: number, size: string, description: string) {
    const [row] = await db.insert(farms).values({ farmerId, name, municipality, barangay, province: "Iloilo", latitude: String(lat), longitude: String(lng), sizeHectares: size, description, deliveryAvailable: true, deliveryFee: "120", deliveryNotes: "Fictional flat demo fee within Iloilo City; real coverage must be confirmed by the farmer.", isDemo: true }).returning();
    return row;
  }
  const fRosa = await farm(rosa.id, "Villanueva Rainfed Paddy", "Alimodian", "Bancal", 10.8214, 122.4312, "2.40", "Fictional rainfed and irrigated rice plots with a small drying area.");
  const fMiguel = await farm(miguel.id, "Bucari Highland Plots", "Leon", "Bucari", 10.8127, 122.2798, "1.80", "Fictional cool upland plots suited to leafy vegetables and tomatoes.");
  const fNanding = await farm(nanding.id, "Soriano Intercropped Fields", "Oton", "Trapi­che", 10.6931, 122.4746, "1.20", "Fictional vegetable beds rotated with corn and legumes.");
  const fLiezel = await farm(liezel.id, "Pama Fruit and Root Plots", "Dumangas", "Balabag", 10.8245, 122.7126, "3.10", "Fictional mixed banana, pineapple, cassava and sweet potato holding.");
  const fRoberto = await farm(roberto.id, "Gallo Collective Aggregation Farm", "Passi City", "Aglalana", 11.1078, 122.6419, "8.50", "Fictional consolidated listings from a producer group; quantities are demo-only.");
  const fEden = await farm(eden.id, "Palabrica Trial Beds", "Cabatuan", "Tiring", 10.8842, 122.4854, "0.75", "Fictional learning beds awaiting demo verification review.");
  await db.insert(addresses).values({ userId: katrina.id, label: "Home", recipient: "Katrina Yulo", phone: "+63 917 000 0000", province: "Iloilo", municipality: "Iloilo City", barangay: "Jaro", street: "Fictional demo address — no real residence", isDefault: true });

  const catData = [
    ["rice-grains", "Rice & grains", "Palay, milled rice and corn for household and volume buyers."],
    ["vegetables", "Vegetables", "Fruiting vegetables, onions, garlic and everyday cooking essentials."],
    ["leafy-greens", "Leafy vegetables", "Pehchay, kangkong and other short-cycle greens."],
    ["fruits", "Fruits", "Bananas, mangoes, pineapple and seasonal tree crops."],
    ["root-crops", "Root crops", "Sweet potato, cassava, ginger and other underground crops."],
    ["herbs-spices", "Herbs & spices", "Aromatics and flavoring crops grown at smaller scales."],
    ["legumes", "Legumes", "Beans, pulses and nitrogen-fixing food crops."],
    ["other", "Other produce", "Specialty and seasonal agricultural products."],
  ] as const;
  const cats: Record<string, string> = {};
  for (const [i, [slug, name, description]] of catData.entries()) {
    const [row] = await db.insert(categories).values({ slug, name, description, sortOrder: i }).returning();
    cats[slug] = row.id;
  }

  const img = {
    vegetables: "https://images.pexels.com/photos/31834232/pexels-photo-31834232.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    greens: "https://images.pexels.com/photos/12955498/pexels-photo-12955498.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    eggplant: "https://images.pexels.com/photos/36618301/pexels-photo-36618301.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    basket: "https://images.pexels.com/photos/5425893/pexels-photo-5425893.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    roots: "https://images.pexels.com/photos/37091858/pexels-photo-37091858.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    sorted: "https://images.pexels.com/photos/8540212/pexels-photo-8540212.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    carrots: "https://images.pexels.com/photos/41244167/pexels-photo-41244167.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    peas: "https://images.pexels.com/photos/39552265/pexels-photo-39552265.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    chili: "https://images.pexels.com/photos/18392965/pexels-photo-18392965.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    fruits: "https://images.pexels.com/photos/1363798/pexels-photo-1363798.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    mixedFruit: "https://images.pexels.com/photos/12194258/pexels-photo-12194258.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
    rice: "https://images.pexels.com/photos/34965367/pexels-photo-34965367.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1200",
  };

  type SeedProduct = { farmer: string; farm: string; cat: string; name: string; slug: string; description: string; price: number; qty: number; unit: string; harvest: number; image: string; featured?: boolean; status?: string };
  const farmerMap: Record<string, string> = { rosa: rosa.id, miguel: miguel.id, nanding: nanding.id, liezel: liezel.id, roberto: roberto.id, eden: eden.id };
  const farmMap: Record<string, string> = { rosa: fRosa.id, miguel: fMiguel.id, nanding: fNanding.id, liezel: fLiezel.id, roberto: fRoberto.id, eden: fEden.id };
  const productData: SeedProduct[] = [
    { farmer: "rosa", farm: "rosa", cat: "rice-grains", name: "Alimodian Dinorado Rice", slug: "alimodian-dinorado-rice-demo", description: "Fictional demo listing of well-dried, aromatic milled rice packed in manageable sacks. Moisture and milling claims must be checked directly with the farmer before purchase.", price: 2650, qty: 24, unit: "sack", harvest: -8, image: img.rice, featured: true },
    { farmer: "roberto", farm: "roberto", cat: "rice-grains", name: "Yellow Corn Grits", slug: "passi-yellow-corn-grits-demo", description: "Fictional coarse-milled yellow corn intended for household cooking and feed formulation inquiries. Sold by the sack with advance notice for bulk preparation.", price: 1780, qty: 40, unit: "sack", harvest: -15, image: img.sorted },
    { farmer: "miguel", farm: "miguel", cat: "vegetables", name: "Bucari Native Tomatoes", slug: "bucari-native-tomatoes-demo", description: "Fictional morning-harvested native tomatoes, sorted into ripe and firm grades so buyers can choose for immediate cooking or longer holding.", price: 58, qty: 180, unit: "kg", harvest: 0, image: img.vegetables, featured: true },
    { farmer: "nanding", farm: "nanding", cat: "vegetables", name: "Oton Red Onions", slug: "oton-red-onions-demo", description: "Fictional cured red onions with outer skins left intact for storage. Sizes are mixed; restaurant buyers may request sorting through a quotation.", price: 105, qty: 120, unit: "kg", harvest: -12, image: img.roots },
    { farmer: "roberto", farm: "roberto", cat: "herbs-spices", name: "Passi Native Garlic", slug: "passi-native-garlic-demo", description: "Fictional small-bulb native garlic with a strong aroma, air-cured and bundled for market. Demo quantities do not represent actual Passi supply.", price: 180, qty: 65, unit: "kg", harvest: -20, image: img.roots },
    { farmer: "nanding", farm: "nanding", cat: "vegetables", name: "Long Purple Eggplant", slug: "oton-long-purple-eggplant-demo", description: "Fictional tender long eggplants picked at market size, kept shaded after harvest and packed in reusable crates to reduce bruising.", price: 48, qty: 95, unit: "kg", harvest: 0, image: img.eggplant, featured: true },
    { farmer: "liezel", farm: "liezel", cat: "fruits", name: "Latundan Bananas", slug: "dumangas-latundan-bananas-demo", description: "Fictional Latundan hands harvested mature-green for safer transport. Allow time to ripen; ripeness preferences can be added to order notes.", price: 52, qty: 260, unit: "kg", harvest: 1, image: img.fruits, featured: true },
    { farmer: "liezel", farm: "liezel", cat: "fruits", name: "Carabao Mangoes", slug: "dumangas-carabao-mangoes-demo", description: "Fictional seasonal Carabao mangoes offered mature-green by the kilogram. Natural size variation is expected and sweetness is not guaranteed before ripening.", price: 95, qty: 80, unit: "kg", harvest: 5, image: img.mixedFruit },
    { farmer: "liezel", farm: "liezel", cat: "fruits", name: "Hawaiian Pineapple", slug: "dumangas-hawaiian-pineapple-demo", description: "Fictional medium pineapples selected for table use, with crowns trimmed only when requested. Whole fruit is counted per piece rather than by weight.", price: 65, qty: 150, unit: "piece", harvest: 2, image: img.fruits },
    { farmer: "miguel", farm: "miguel", cat: "leafy-greens", name: "Bucari Pechay Bundles", slug: "bucari-pechay-bundles-demo", description: "Fictional crisp pehchay bundled after field heat is removed. Best ordered for same-day pickup; leafy produce naturally loses quality in warm storage.", price: 35, qty: 90, unit: "bundle", harvest: 0, image: img.greens, featured: true },
    { farmer: "nanding", farm: "nanding", cat: "leafy-greens", name: "Fresh Kangkong", slug: "oton-fresh-kangkong-demo", description: "Fictional young kangkong cut in the cool morning and tied into cooking-size bundles. Keep cool and use promptly after receipt.", price: 25, qty: 110, unit: "bundle", harvest: 0, image: img.greens },
    { farmer: "liezel", farm: "liezel", cat: "root-crops", name: "Orange Sweet Potato", slug: "dumangas-orange-sweet-potato-demo", description: "Fictional orange-fleshed sweet potato, brushed clean rather than washed to avoid excess moisture. Mixed sizes suit boiling and processing.", price: 45, qty: 210, unit: "kg", harvest: -3, image: img.carrots },
    { farmer: "roberto", farm: "roberto", cat: "root-crops", name: "Food-grade Cassava", slug: "passi-food-grade-cassava-demo", description: "Fictional freshly lifted cassava for food preparation, supplied unpeeled. Buyers should arrange quick processing because cassava deteriorates after harvest.", price: 28, qty: 600, unit: "kg", harvest: 1, image: img.roots },
    { farmer: "miguel", farm: "miguel", cat: "herbs-spices", name: "Young Ginger", slug: "bucari-young-ginger-demo", description: "Fictional thin-skinned young ginger with a milder bite, dug in small batches. Surface soil is retained to reduce unnecessary handling damage.", price: 120, qty: 45, unit: "kg", harvest: 3, image: img.roots },
    { farmer: "nanding", farm: "nanding", cat: "vegetables", name: "Tender Okra", slug: "oton-tender-okra-demo", description: "Fictional okra harvested young and packed without compression. Regular picking supports the next flush; listed stock is updated as harvest becomes available.", price: 60, qty: 55, unit: "kg", harvest: 0, image: img.peas },
    { farmer: "eden", farm: "eden", cat: "vegetables", name: "Cabatuan Chili Mix", slug: "cabatuan-chili-mix-demo", description: "Fictional mixed red and green chilies from a learning-farm profile awaiting verification. Listing is paused until the demo review workflow is completed.", price: 160, qty: 18, unit: "kg", harvest: 1, image: img.chili, status: "paused" },
  ];
  const productIds: Record<string, string> = {};
  for (const p of productData) {
    const [row] = await db.insert(products).values({ farmerId: farmerMap[p.farmer], farmId: farmMap[p.farm], categoryId: cats[p.cat], name: p.name, slug: p.slug, description: p.description, price: money(p.price), unit: p.unit, harvestDate: date(p.harvest), isFeatured: !!p.featured, isDemo: true, status: p.status || "active" }).returning();
    productIds[p.slug] = row.id;
    await db.insert(inventory).values({ productId: row.id, quantity: money(p.qty), lowStockThreshold: p.unit === "sack" ? "3" : "15" });
    await db.insert(productImages).values({ productId: row.id, url: p.image, alt: `${p.name} — illustrative stock photograph`, sortOrder: 0 });
  }

  async function order(number: string, buyerId: string, farmerId: string, status: string, items: { slug: string; name: string; qty: number; price: number; unit: string }[], fulfilment = "pickup", createdOffset = -2) {
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
    const fee = fulfilment === "farmer_delivery" ? 120 : 0;
    const [row] = await db.insert(orders).values({ orderNumber: number, buyerId, farmerId, status, fulfilmentMethod: fulfilment, subtotal: money(subtotal), deliveryFee: money(fee), total: money(subtotal + fee), paymentMethod: fulfilment === "pickup" ? "cash_on_pickup" : "bank_transfer", paymentStatus: status === "completed" ? "manually_confirmed" : "pending", deliveryAddress: fulfilment === "pickup" ? null : "Fictional delivery address, Jaro, Iloilo City", notes: "Fictional demo order — no real transaction occurred.", completedAt: status === "completed" ? day(createdOffset + 1) : null, createdAt: day(createdOffset), updatedAt: day(createdOffset + 1) }).returning();
    for (const item of items) await db.insert(orderItems).values({ orderId: row.id, productId: productIds[item.slug], productName: item.name, quantity: money(item.qty), unitPrice: money(item.price), unit: item.unit, subtotal: money(item.qty * item.price) });
    await db.insert(payments).values({ orderId: row.id, provider: "manual_demo", method: fulfilment === "pickup" ? "cash_on_pickup" : "bank_transfer", status: status === "completed" ? "manually_confirmed" : "pending", amount: money(subtotal + fee), reference: "DEMO-NOT-A-PAYMENT", paidAt: status === "completed" ? day(createdOffset + 1) : null });
    await db.insert(deliveries).values({ orderId: row.id, method: fulfilment, status: status === "completed" ? "delivered" : status === "out_for_delivery" ? "in_transit" : "not_started", fee: money(fee), address: fulfilment === "pickup" ? null : "Fictional delivery address, Jaro, Iloilo City" });
    return row;
  }
  const o1 = await order("ANI-DEMO-1001", katrina.id, miguel.id, "completed", [{ slug: "bucari-native-tomatoes-demo", name: "Bucari Native Tomatoes", qty: 5, price: 58, unit: "kg" }, { slug: "bucari-pechay-bundles-demo", name: "Bucari Pechay Bundles", qty: 3, price: 35, unit: "bundle" }], "pickup", -32);
  const o2 = await order("ANI-DEMO-1002", paolo.id, liezel.id, "completed", [{ slug: "dumangas-latundan-bananas-demo", name: "Latundan Bananas", qty: 12, price: 52, unit: "kg" }], "farmer_delivery", -20);
  const o3 = await order("ANI-DEMO-1003", bistro.id, rosa.id, "preparing", [{ slug: "alimodian-dinorado-rice-demo", name: "Alimodian Dinorado Rice", qty: 3, price: 2650, unit: "sack" }], "farmer_delivery", -1);
  const o4 = await order("ANI-DEMO-1004", katrina.id, miguel.id, "pending", [{ slug: "bucari-native-tomatoes-demo", name: "Bucari Native Tomatoes", qty: 4, price: 58, unit: "kg" }], "pickup", 0);
  const o5 = await order("ANI-DEMO-1005", bistro.id, liezel.id, "out_for_delivery", [{ slug: "dumangas-hawaiian-pineapple-demo", name: "Hawaiian Pineapple", qty: 20, price: 65, unit: "piece" }], "farmer_delivery", -2);
  await order("ANI-DEMO-1006", paolo.id, nanding.id, "rejected", [{ slug: "oton-red-onions-demo", name: "Oton Red Onions", qty: 10, price: 105, unit: "kg" }], "pickup", -12);
  await order("ANI-DEMO-1007", katrina.id, miguel.id, "completed", [{ slug: "bucari-native-tomatoes-demo", name: "Bucari Native Tomatoes", qty: 8, price: 54, unit: "kg" }], "pickup", -62);
  await order("ANI-DEMO-1008", bistro.id, liezel.id, "completed", [{ slug: "dumangas-latundan-bananas-demo", name: "Latundan Bananas", qty: 30, price: 50, unit: "kg" }], "farmer_delivery", -92);
  await db.insert(reviews).values([
    { orderId: o1.id, buyerId: katrina.id, farmerId: miguel.id, rating: 5, productQuality: 5, communication: 5, fulfilment: 4, feedback: "Fictional review: the sorting instructions were clear and pickup was easy to arrange in this demo workflow." },
    { orderId: o2.id, buyerId: paolo.id, farmerId: liezel.id, rating: 4, productQuality: 4, communication: 5, fulfilment: 4, feedback: "Fictional review: ripeness notes were helpful. This is demo content, not feedback from a real customer." },
  ]);

  const [quote] = await db.insert(quotations).values({ businessId: bistro.id, title: "Weekly vegetables for a fictional 40-seat restaurant", notes: "Demo RFQ. Firm vegetables preferred; deliveries split into two drops each week.", targetDeliveryDate: date(10), deliveryLocation: "La Paz, Iloilo City (fictional business address)", status: "open" }).returning();
  await db.insert(quotationItems).values([
    { quotationId: quote.id, categoryId: cats.vegetables, productName: "Native tomatoes", quantity: "60", unit: "kg", targetPrice: "55" },
    { quotationId: quote.id, categoryId: cats.vegetables, productName: "Long eggplant", quantity: "40", unit: "kg", targetPrice: "45" },
    { quotationId: quote.id, categoryId: cats["leafy-greens"], productName: "Pechay", quantity: "35", unit: "bundle", targetPrice: "30" },
  ]);
  await db.insert(quotationOffers).values([
    { quotationId: quote.id, farmerId: miguel.id, totalPrice: "6320", message: "Fictional offer: tomatoes and pechay can be supplied; eggplant would need another grower. Sorting included.", validUntil: date(6) },
    { quotationId: quote.id, farmerId: roberto.id, totalPrice: "5980", message: "Fictional collective offer for the full list, subject to final harvest inspection two days before delivery.", validUntil: date(5) },
  ]);

  const [conversation] = await db.insert(conversations).values({ buyerId: katrina.id, farmerId: miguel.id, orderId: o4.id, productId: productIds["bucari-native-tomatoes-demo"] }).returning();
  await db.insert(messages).values([
    { conversationId: conversation.id, senderId: katrina.id, body: "Demo message: Are the tomatoes firm enough for pickup tomorrow afternoon?", createdAt: day(0) },
    { conversationId: conversation.id, senderId: miguel.id, body: "Demo reply: Yes, I can set aside the firmer grade. Please message before leaving for the farm.", createdAt: day(0) },
  ]);
  await db.insert(notifications).values([
    { userId: miguel.id, type: "new_order", title: "New demo order ANI-DEMO-1004", body: "Katrina requested 4 kg of native tomatoes. Review and accept or reject the order.", href: "/dashboard" },
    { userId: katrina.id, type: "order_update", title: "Your demo order is awaiting review", body: "The farmer has been notified. No payment has been collected.", href: "/dashboard" },
    { userId: roberto.id, type: "low_inventory", title: "Garlic stock needs attention", body: "This is an example of a low-inventory notification, not a live supply alert.", href: "/dashboard" },
  ]);

  const priceSeries = [
    { name: "Native tomatoes", cat: "vegetables", municipality: "Leon", base: 50, unit: "kg", values: [49, 51, 52, 50, 54, 58] },
    { name: "Latundan bananas", cat: "fruits", municipality: "Dumangas", base: 46, unit: "kg", values: [44, 45, 47, 48, 50, 52] },
    { name: "Red onions", cat: "vegetables", municipality: "Oton", base: 98, unit: "kg", values: [92, 95, 97, 99, 102, 105] },
  ];
  for (const series of priceSeries) {
    for (const [i, value] of series.values.entries()) {
      await db.insert(marketPrices).values({ categoryId: cats[series.cat], productName: series.name, province: "Iloilo", municipality: series.municipality, price: money(value), unit: series.unit, sourceType: "illustrative_demo", sourceName: "AniConnect fictional seed — not observed market data", notes: `Illustrative point ${i + 1}; must not be used for pricing decisions.`, recordedAt: day((i - 5) * 7) });
    }
  }

  const forecasts = await db.insert(harvestForecasts).values([
    { farmerId: miguel.id, farmId: fMiguel.id, categoryId: cats.vegetables, productName: "Native tomatoes — next flush", quantity: "240", unit: "kg", expectedHarvestDate: date(14), expectedPrice: "56", status: "growing", isDemo: true },
    { farmerId: liezel.id, farmId: fLiezel.id, categoryId: cats.fruits, productName: "Carabao mangoes", quantity: "400", unit: "kg", expectedHarvestDate: date(28), expectedPrice: "90", status: "planned", isDemo: true },
    { farmerId: rosa.id, farmId: fRosa.id, categoryId: cats["rice-grains"], productName: "Dinorado palay", quantity: "80", unit: "sack", expectedHarvestDate: date(45), expectedPrice: "1350", status: "growing", isDemo: true },
    { farmerId: nanding.id, farmId: fNanding.id, categoryId: cats["leafy-greens"], productName: "Kangkong", quantity: "180", unit: "bundle", expectedHarvestDate: date(9), expectedPrice: "24", status: "growing", isDemo: true },
  ]).returning();
  await db.insert(harvestInterests).values({ forecastId: forecasts[1].id, buyerId: bistro.id, quantity: "80", message: "Fictional early interest for restaurant desserts; final grade and volume to be confirmed." });

  const resources = [
    { slug: "reduce-tomato-postharvest-loss", title: "Keep tomatoes marketable after harvest", category: "Post-harvest handling", minutes: 6, excerpt: "A practical field-to-buyer checklist for shade, sorting, crates and transport.", content: `Harvest timing matters\n\nPick at the maturity stage your buyer expects. Avoid harvesting wet fruit when possible, and keep picking containers clean. This guide is general education, not a crop-specific prescription.\n\nRemove field heat\n\nMove harvested tomatoes into shade promptly. Do not leave sealed containers in direct sun. Use clean, ventilated crates and avoid overfilling; compression damage may appear later as rot.\n\nSort before transport\n\nSeparate damaged, diseased and overripe fruit. Keep a record of rejected volume and its cause. Simple records reveal whether losses happen during picking, packing or transport.\n\nPlan the handoff\n\nAgree on pickup time, grade and packaging before harvest. Confirm vehicle cleanliness and avoid placing produce beside fuel, chemicals or strongly scented goods.\n\nSafety note\n\nDo not apply unapproved chemicals to extend shelf life. For severe disease or food-safety concerns, consult your municipal agriculture office or a qualified professional.` },
    { slug: "low-cost-harvest-calendar", title: "Build a low-cost harvest calendar", category: "Farm planning", minutes: 5, excerpt: "Use planting dates, expected duration and buyer interest to stagger supply.", content: `Start with your own records\n\nWrite down crop, plot, planting date, expected days to harvest and likely volume. Treat the first calendar as an estimate and update it after each cycle.\n\nStagger manageable batches\n\nInstead of planting the entire area at once, evaluate smaller plantings spaced by one or two weeks. Consider labor, water and market access before changing your schedule.\n\nPublish conservative forecasts\n\nExpected harvest dates can move with rainfall, pest pressure and temperature. Publish a realistic range internally and revise your marketplace forecast when field conditions change.\n\nConnect supply with demand\n\nBuyer expressions of interest are not guaranteed orders. Confirm quantity, quality and logistics in writing before harvesting for a particular buyer.` },
    { slug: "leafy-greens-cold-chain-android", title: "A practical cool chain for leafy greens", category: "Crop management", minutes: 7, excerpt: "Reduce wilting using timing, shade, clean water and careful handling—without expensive equipment.", content: `Harvest cool\n\nEarly morning harvest generally reduces heat stress. Use clean tools and containers. Remove yellowing or damaged leaves before bundling.\n\nWater and food safety\n\nIf washing is appropriate for the crop and buyer specification, use water that is safe for food contact. Do not allow produce to sit in dirty recharge water.\n\nDrain and ventilate\n\nExcess free water can encourage damage. Drain greens and use breathable packaging suited to the transport time. Keep them away from direct sun and hot vehicle surfaces.\n\nShorten the route\n\nCoordinate buyer pickup before harvest. Record the time from cutting to handoff; this simple metric can help you improve without new machinery.` },
    { slug: "philippine-agri-support-directory", title: "Where to ask about agricultural assistance", category: "Government support", minutes: 4, excerpt: "How to prepare questions for your municipal agriculture office and national agencies.", content: `Start locally\n\nYour Municipal or City Agriculture Office can explain locally available training, registration and assistance. Programs and eligibility change, so verify current requirements directly.\n\nPrepare basic information\n\nBring only documents requested through an official channel. Prepare your farm location, crops, approximate area and a specific question. Do not send identification documents to unofficial social media accounts.\n\nNational starting points\n\nThe Department of Agriculture, Philippine Crop Insurance Corporation, Agricultural Training Institute and Land Bank of the Philippines publish program information on their official websites. AniConnect does not claim affiliation or guarantee approval.\n\nAvoid fixers\n\nNo legitimate approval should depend on paying an unofficial intermediary. Keep official receipts and verify contact details independently.` },
    { slug: "phone-based-farm-records", title: "Useful farm records using only a phone", category: "Farm technology", minutes: 5, excerpt: "Track costs, inventory and buyer commitments with a simple offline-first routine.", content: `One notebook, four sections\n\nRecord input costs, labor, harvest volume and sales. A paper notebook photographed for backup is enough to begin. Avoid storing passwords or ID photos in public albums.\n\nRecord at the event\n\nEnter expenses when purchased and harvest quantities when weighed. Consistent simple records are more useful than complicated sheets that are rarely updated.\n\nReview weekly\n\nCompare expected and actual harvest, unsold quantity and reasons for rejection. Use this review to adjust your next listing rather than guessing demand.\n\nProtect your accounts\n\nUse a unique password, lock your phone and sign out on shared devices. Never share one-time passwords with someone claiming to be platform support.` },
    { slug: "safer-pest-decisions", title: "Safer pest and disease decisions", category: "Crop management", minutes: 8, excerpt: "Scout, identify and escalate before choosing a control measure.", content: `Identify before acting\n\nPhotograph the affected plant, note the crop stage and check both sides of leaves. Similar symptoms can have different causes. Avoid applying a product solely because it worked on another crop.\n\nUse integrated pest management\n\nStart with prevention, field sanitation, resistant varieties where appropriate, monitoring and physical controls. Preserve beneficial organisms and consider economic injury rather than reacting to every insect.\n\nPesticide safety\n\nIf a pesticide is legally registered and appropriate, follow the approved label, protective equipment, dosage and pre-harvest interval. Never reuse pesticide containers for food or water. Keep products locked away from children and animals.\n\nGet expert help\n\nAniConnect and its assistant do not replace agronomists, veterinarians or local agriculture officers. Seek professional diagnosis for rapid spread, unknown disease or significant crop loss.` },
  ];
  for (const r of resources) await db.insert(educationalResources).values({ authorId: admin.id, slug: r.slug, title: r.title, excerpt: r.excerpt, content: r.content, category: r.category, readMinutes: r.minutes, isPublished: true, isDemo: true, publishedAt: day(-10) });

  await db.insert(announcements).values({ authorId: admin.id, title: "Iloilo pilot workspace", body: "All farmers, prices and transactions in this environment are fictional demo data. No real orders or payments are taking place.", audience: "all", isActive: true });
  await db.insert(searchEvents).values([
    { userId: katrina.id, query: "tomatoes", category: "vegetables", location: "Iloilo City", createdAt: day(-1) },
    { userId: bistro.id, query: "tomatoes bulk", category: "vegetables", location: "Iloilo City", createdAt: day(-2) },
    { userId: paolo.id, query: "bananas", category: "fruits", location: "Jaro", createdAt: day(-3) },
  ]);
  await db.insert(auditLogs).values({ actorId: admin.id, action: "seeded_demo_environment", entityType: "system", metadata: { fictional: true, warning: "No seeded record is real-world evidence." } });
  console.log(`Seeded ${productData.length} products, ${resources.length} resources, ${priceSeries.length * 6} illustrative price points.`);
  console.log(`Demo sign-ins use password: ${password}`);
}

seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await pool.end(); });
