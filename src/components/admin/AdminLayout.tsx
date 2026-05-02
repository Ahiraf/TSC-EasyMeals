import { ReactNode } from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <AdminSidebar />
      <AdminTopbar />
      <main className="pt-20 md:pt-16 md:ml-64 md:pl-6 pl-4 pr-4 md:pr-6 pb-8">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
