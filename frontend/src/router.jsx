import { lazy, Suspense } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { roles } from "@/lib/constants";

function lazyNamed(importer, exportName) {
  return lazy(async () => {
    const module = await importer();
    return { default: module[exportName] };
  });
}

function page(Component, props) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-6" aria-label="Loading page">
          <LoadingSkeleton className="h-12 w-64" />
          <LoadingSkeleton className="h-72 w-full" />
        </div>
      }
    >
      <Component {...props} />
    </Suspense>
  );
}

const LoginPage = lazyNamed(() => import("@/pages/LoginPage"), "LoginPage");
const DashboardPage = lazyNamed(() => import("@/pages/DashboardPage"), "DashboardPage");
const AssetsPage = lazyNamed(() => import("@/pages/AssetsPage"), "AssetsPage");
const AssetFormPage = lazyNamed(() => import("@/pages/AssetFormPage"), "AssetFormPage");
const AssetDetailsPage = lazyNamed(
  () => import("@/pages/AssetDetailsPage"),
  "AssetDetailsPage"
);
const InspectionFormPage = lazyNamed(
  () => import("@/pages/InspectionFormPage"),
  "InspectionFormPage"
);
const InspectionsPage = lazyNamed(() => import("@/pages/InspectionsPage"), "InspectionsPage");
const InspectionDetailsPage = lazyNamed(
  () => import("@/pages/InspectionDetailsPage"),
  "InspectionDetailsPage"
);
const UsersPage = lazyNamed(() => import("@/pages/UsersPage"), "UsersPage");
const PublicPassportPage = lazyNamed(
  () => import("@/pages/PublicPassportPage"),
  "PublicPassportPage"
);
const UnauthorizedPage = lazyNamed(
  () => import("@/pages/UnauthorizedPage"),
  "UnauthorizedPage"
);
const NotFoundPage = lazyNamed(() => import("@/pages/NotFoundPage"), "NotFoundPage");

export const router = createBrowserRouter([
  {
    path: "/login",
    element: page(LoginPage)
  },
  {
    path: "/passport/:assetCode",
    element: page(PublicPassportPage),
    handle: {
      title: "Public Asset Passport",
      crumb: ({ assetCode }) => `Passport ${assetCode}`
    }
  },
  {
    path: "/unauthorised",
    element: page(UnauthorizedPage),
    handle: {
      title: "Unauthorized",
      crumb: () => "Unauthorized"
    }
  },
  {
    element: <ProtectedRoute roles={[roles.ADMIN, roles.TECHNICIAN]} />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />
          },
          {
            path: "/dashboard",
            element: page(DashboardPage),
            handle: {
              title: "Dashboard",
              crumb: () => "Dashboard"
            }
          },
          {
            path: "/assets",
            element: page(AssetsPage),
            handle: {
              title: "Assets",
              crumb: () => "Assets"
            }
          },
          {
            element: <ProtectedRoute roles={[roles.ADMIN]} />,
            children: [
              {
                path: "/assets/new",
                element: page(AssetFormPage, { mode: "create" }),
                handle: {
                  title: "Register Asset",
                  crumb: () => "New asset"
                }
              },
              {
                path: "/assets/:id/edit",
                element: page(AssetFormPage, { mode: "edit" }),
                handle: {
                  title: "Edit Asset",
                  crumb: () => "Edit asset"
                }
              }
            ]
          },
          {
            path: "/assets/:id",
            element: page(AssetDetailsPage),
            handle: {
              title: "Asset Passport",
              crumb: () => "Asset details"
            }
          },
          {
            path: "/assets/:id/inspect",
            element: page(InspectionFormPage),
            handle: {
              title: "Record Inspection",
              crumb: () => "Inspect"
            }
          },
          {
            path: "/inspections",
            element: page(InspectionsPage),
            handle: {
              title: "Inspections",
              crumb: () => "Inspections"
            }
          },
          {
            path: "/inspections/:id",
            element: page(InspectionDetailsPage),
            handle: {
              title: "Inspection Details",
              crumb: () => "Inspection details"
            }
          },
          {
            element: <ProtectedRoute roles={[roles.ADMIN]} />,
            children: [
              {
                path: "/users",
                element: page(UsersPage),
                handle: {
                  title: "Users",
                  crumb: () => "Users"
                }
              }
            ]
          }
        ]
      }
    ]
  },
  {
    path: "*",
    element: page(NotFoundPage)
  }
], {
  future: {
    v7_relativeSplatPath: true
  }
});
