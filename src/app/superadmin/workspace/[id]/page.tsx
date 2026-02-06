"use client";

import React from "react";
import { useParams } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import WorkspaceDetailView from "@/components/workspace/WorkspaceDetailView";

const SuperAdminWorkspaceDetailPage = () => {
  const params = useParams();
  const workspaceId = params.id as string;

  return (
    <WorkspaceDetailView
      workspaceId={workspaceId}
      sidebar={<Sidebar />}
      backPath="/superadmin"
    />
  );
};

export default SuperAdminWorkspaceDetailPage;
