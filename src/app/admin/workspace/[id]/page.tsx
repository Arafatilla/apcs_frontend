"use client";

import React from "react";
import { useParams } from "next/navigation";
import AdminSidebar from "@/components/layout/admin/AdminSidebar";
import WorkspaceDetailView from "@/components/workspace/WorkspaceDetailView";

const AdminWorkspaceDetailPage = () => {
  const params = useParams();
  const workspaceId = params.id as string;

  return (
    <WorkspaceDetailView
      workspaceId={workspaceId}
      sidebar={<AdminSidebar />}
      backPath="/admin"
    />
  );
};

export default AdminWorkspaceDetailPage;
