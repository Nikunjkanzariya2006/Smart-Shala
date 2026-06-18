import React from 'react';
import { Outlet } from 'react-router-dom';
import TeacherSidebar from './Teacher/components/TeacherSidebar';

const AppLayout = () => {
  return (
    <div className="flex w-screen h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Sidebar - responsive width */}
      <div className="w-20 lg:w-64 flex-shrink-0">
        <TeacherSidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-zinc-950 p-6 lg:p-8">
        <div className="max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AppLayout;