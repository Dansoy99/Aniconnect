import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, businessProfiles, disputes, educationalResources, farms, farmerProfiles, harvestForecasts, products, reports, reviews, users, verificationDocuments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCategories, listProducts } from "@/lib/market";
import { businessQuotations, dashboardNotifications, dashboardOrders, openFarmerQuotations, sixMonthChart } from "@/lib/dashboard-data";
import { FarmerWorkspace } from "@/components/dashboard/farmer-workspace";
import { BuyerWorkspace } from "@/components/dashboard/buyer-workspace";
import { BusinessWorkspace } from "@/components/dashboard/business-workspace";
import { AdminWorkspace } from "@/components/dashboard/admin-workspace";
export const dynamic = "force-dynamic";
export default async function DashboardPage() {
  const user = await getCurrentUser(); if (!user) redirect("/auth");
  const [orderRows, notificationRows] = await Promise.all([dashboardOrders(user.id, user.role), dashboardNotifications(user.id)]);
  if (user.role === "farmer") {
    const [profile] = await db.select().from(farmerProfiles).where(eq(farmerProfiles.userId, user.id)).limit(1); if (!profile) redirect("/auth");
    const [farmRows, productResult, categoryRows, forecastRows, quoteRows] = await Promise.all([db.select().from(farms).where(eq(farms.farmerId, user.id)), listProducts({ farmerId: user.id, includeInactive: true, limit: 48 }), getCategories(), db.select().from(harvestForecasts).where(eq(harvestForecasts.farmerId, user.id)).orderBy(harvestForecasts.expectedHarvestDate), openFarmerQuotations()]);
    return <FarmerWorkspace userId={user.id} demo={user.isDemo} profile={{ farmName: profile.farmName, bio: profile.bio, verificationStatus: profile.verificationStatus, rejectionReason: profile.rejectionReason, rating: profile.rating, ratingCount: profile.ratingCount }} farms={farmRows.map((f) => ({ id: f.id, name: f.name, province: f.province, municipality: f.municipality, barangay: f.barangay, description: f.description, deliveryAvailable: f.deliveryAvailable, deliveryFee: f.deliveryFee, deliveryNotes: f.deliveryNotes, latitude: f.latitude, longitude: f.longitude }))} products={productResult.products} orders={orderRows} categories={categoryRows.map((c) => ({ id: c.id, name: c.name }))} forecasts={forecastRows.map((f) => ({ id: f.id, productName: f.productName, quantity: f.quantity, unit: f.unit, expectedHarvestDate: f.expectedHarvestDate, expectedPrice: f.expectedPrice, status: f.status }))} quotations={quoteRows} notifications={notificationRows} />;
  }
  if (user.role === "business") {
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.userId, user.id)).limit(1); if (!profile) redirect("/auth");
    const [quoteRows, reviewRows] = await Promise.all([businessQuotations(user.id), db.select({ orderId: reviews.orderId }).from(reviews).where(eq(reviews.buyerId, user.id))]);
    return <BusinessWorkspace userId={user.id} businessName={profile.businessName} verificationStatus={profile.verificationStatus} demo={user.isDemo} orders={orderRows} quotations={quoteRows} notifications={notificationRows} reviewedIds={reviewRows.map((r) => r.orderId)} />;
  }
  if (user.role === "admin") {
    const [userRows, farmerRows, businessRows, documentRows, productRows, reportRows, auditRows, disputeRows, resourceRows] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)).limit(100), db.select().from(farmerProfiles), db.select().from(businessProfiles), db.select().from(verificationDocuments), db.select({ id: products.id }).from(products),
      db.select({ report: reports, reporterName: users.name }).from(reports).innerJoin(users, eq(users.id, reports.reporterId)).orderBy(desc(reports.createdAt)).limit(30),
      db.select({ log: auditLogs, actorName: users.name }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId)).orderBy(desc(auditLogs.createdAt)).limit(40),
      db.select().from(disputes).orderBy(desc(disputes.createdAt)).limit(30),
      db.select().from(educationalResources).orderBy(desc(educationalResources.createdAt)).limit(50),
    ]);
    const adminUsers = userRows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, isDemo: u.isDemo, createdAt: u.createdAt.toISOString(), verificationStatus: u.role === "farmer" ? farmerRows.find((p) => p.userId === u.id)?.verificationStatus : u.role === "business" ? businessRows.find((p) => p.userId === u.id)?.verificationStatus : undefined, documentIds: documentRows.filter((d) => d.userId === u.id).map((d) => d.id) }));
    return <AdminWorkspace demo={user.isDemo} users={adminUsers} orders={orderRows} productCount={productRows.length} reports={reportRows.map((r) => ({ id: r.report.id, reason: r.report.reason, details: r.report.details, status: r.report.status, reporterName: r.reporterName, createdAt: r.report.createdAt.toISOString() }))} audits={auditRows.map((r) => ({ id: r.log.id, action: r.log.action, entityType: r.log.entityType, entityId: r.log.entityId, actorName: r.actorName, createdAt: r.log.createdAt.toISOString() }))} disputes={disputeRows.map((d) => ({ id: d.id, orderId: d.orderId, orderNumber: orderRows.find((o) => o.id === d.orderId)?.orderNumber || d.orderId.slice(0, 8), reason: d.reason, status: d.status, createdAt: d.createdAt.toISOString() }))} resources={resourceRows.map((r) => ({ id: r.id, title: r.title, excerpt: r.excerpt, content: r.content, category: r.category, language: r.language, readMinutes: r.readMinutes, isPublished: r.isPublished }))} chart={sixMonthChart(orderRows)} />;
  }
  const reviewRows = await db.select({ orderId: reviews.orderId }).from(reviews).where(eq(reviews.buyerId, user.id));
  return <BuyerWorkspace userId={user.id} name={user.name} demo={user.isDemo} orders={orderRows} notifications={notificationRows} reviewedIds={reviewRows.map((r) => r.orderId)} />;
}
