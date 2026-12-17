import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { RequireAuth } from '@/app/RequireAuth'
import { AppShell } from '@/core/shell/AppShell'
import { WorkspaceProvider } from '@/core/scope/WorkspaceProvider'
import { BranchReportsPage } from '@/analytics/pages/BranchReportsPage'
import { OwnerReportsPage } from '@/analytics/pages/OwnerReportsPage'
import { SalonAppointmentsPage } from '@/domains/salon/SalonAppointmentsPage'
import { ReceptionEventsPage } from '@/domains/reception/ReceptionEventsPage'
import { HotelGuestFolioPage } from '@/domains/hotel/HotelGuestFolioPage'
import { HotelHousekeepingPage } from '@/domains/hotel/HotelHousekeepingPage'
import { HotelRoomAllocationPage } from '@/domains/hotel/HotelRoomAllocationPage'
import { HotelStaysPage } from '@/domains/hotel/HotelStaysPage'
import { AttendancePage } from '@/pages/AttendancePage'
import { CalendarPage } from '@/pages/CalendarPage'
import { CatalogPage } from '@/pages/CatalogPage'
import { ExpensesPage } from '@/pages/ExpensesPage'
import { PayrollPage } from '@/pages/PayrollPage'
import { CustomersPage } from '@/pages/CustomersPage'
import { DesignReferencePage } from '@/pages/DesignReferencePage'
import { InternalDashboardPage } from '@/pages/InternalDashboardPage'
import { InventoryPage } from '@/pages/InventoryPage'
import { PosLayout } from '@/domains/pos/PosLayout'
import { PosExpensesPage } from '@/domains/pos/PosExpensesPage'
import { PosPage } from '@/pages/PosPage'
import { LoginPage } from '@/pages/LoginPage'
import { PublicLayout } from '@/public/layout/PublicLayout'
import { HotelBookingPage } from '@/public/pages/HotelBookingPage'
import { PublicLandingPage } from '@/public/pages/PublicLandingPage'
import { ReceptionBookingPage } from '@/public/pages/ReceptionBookingPage'
import { AboutPage } from '@/public/pages/AboutPage'
import { ContactPage } from '@/public/pages/ContactPage'
import { FaqPage } from '@/public/pages/FaqPage'
import { BoutiqueHotelPage } from '@/public/pages/BoutiqueHotelPage'
import { ReceptionEventsInfoPage } from '@/public/pages/ReceptionEventsInfoPage'
import { SalonBookingPage } from '@/public/pages/SalonBookingPage'
import { SalonWellnessPage } from '@/public/pages/SalonWellnessPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<PublicLandingPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="salon-wellness" element={<SalonWellnessPage />} />
          <Route path="reception-events" element={<ReceptionEventsInfoPage />} />
          <Route path="boutique-hotel" element={<BoutiqueHotelPage />} />
          <Route path="book/salon" element={<SalonBookingPage />} />
          <Route path="book/reception" element={<ReceptionBookingPage />} />
          <Route path="book/hotel" element={<HotelBookingPage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/internal"
          element={
            <RequireAuth>
              <WorkspaceProvider>
                <AppShell />
              </WorkspaceProvider>
            </RequireAuth>
          }
        >
          <Route index element={<InternalDashboardPage />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="pos" element={<PosLayout />}>
            <Route index element={<PosPage />} />
            <Route path="expenses" element={<PosExpensesPage />} />
          </Route>
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="payroll" element={<PayrollPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="salon/appointments" element={<SalonAppointmentsPage />} />
          <Route path="reception/events" element={<ReceptionEventsPage />} />
          <Route path="hotel/allocation" element={<HotelRoomAllocationPage />} />
          <Route path="hotel/folio/:stayId" element={<HotelGuestFolioPage />} />
          <Route path="hotel/stays" element={<HotelStaysPage />} />
          <Route path="hotel/housekeeping" element={<HotelHousekeepingPage />} />
          <Route path="reports" element={<BranchReportsPage />} />
          <Route path="reports/owner" element={<OwnerReportsPage />} />
          <Route path="design-reference" element={<DesignReferencePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}