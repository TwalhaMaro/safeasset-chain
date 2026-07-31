import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { createUser, listUsers, updateUserStatus } from "@/api/users";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable } from "@/components/ui/DataTable";
import { ErrorState } from "@/components/ui/ErrorState";
import { Field, Input, Select } from "@/components/ui/FormControls";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/formatters";
import { roles } from "@/lib/constants";
import { useToast } from "@/providers/ToastProvider";

const schema = z.object({
  fullName: z.string().min(2, "Full name is required."),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum([roles.ADMIN, roles.TECHNICIAN]),
  active: z.enum(["true", "false"])
});

export function UsersPage() {
  const { success, error: showError } = useToast();
  const [state, setState] = useState({
    isLoading: true,
    error: "",
    data: { items: [], pagination: null }
  });
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [toggleUser, setToggleUser] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      role: roles.TECHNICIAN,
      active: "true"
    }
  });

  const loadUsers = useCallback(async () => {
    setState((current) => ({ ...current, isLoading: true, error: "" }));
    try {
      const data = await listUsers({ page, pageSize: 10 });
      setState({ isLoading: false, error: "", data });
    } catch (error) {
      setState((current) => ({
        ...current,
        isLoading: false,
        error: getErrorMessage(error, "Users could not be loaded.")
      }));
    }
  }, [page]);

  useEffect(() => {
    document.title = "Users | SafeAsset";
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function onSubmit(values) {
    try {
      await createUser({
        ...values,
        active: values.active === "true"
      });
      success("User account created.");
      setModalOpen(false);
      reset();
      await loadUsers();
    } catch (error) {
      showError(getErrorMessage(error, "User account could not be created."));
    }
  }

  async function handleToggle() {
    try {
      await updateUserStatus(toggleUser.id, {
        active: !toggleUser.active
      });
      success("User status updated.");
      setToggleUser(null);
      await loadUsers();
    } catch (error) {
      showError(getErrorMessage(error, "User status could not be updated."));
    }
  }

  const columns = [
    {
      key: "fullName",
      header: "User",
      render: (row) => (
        <div>
          <p className="font-semibold text-app-ink">{row.fullName}</p>
          <p className="mt-1 text-sm text-app-muted">{row.email}</p>
        </div>
      )
    },
    {
      key: "role",
      header: "Role",
      render: (row) => <StatusBadge status={row.role} />
    },
    {
      key: "active",
      header: "Status",
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            row.active ? "bg-app-emeraldSoft text-app-emerald" : "bg-app-redSoft text-app-red"
          }`}
        >
          {row.active ? "Active" : "Inactive"}
        </span>
      )
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => formatDateTime(row.createdAt)
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <Button
          variant="secondary"
          className="min-h-9 px-3"
          onClick={() => setToggleUser(row)}
        >
          {row.active ? "Deactivate" : "Activate"}
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="User management"
        description="Provision, review, and activate or deactivate user accounts through the backend administration endpoints."
        actions={
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add user
          </Button>
        }
      />

      {state.isLoading ? (
        <LoadingSkeleton className="h-80 w-full" />
      ) : state.error ? (
        <ErrorState
          title="User administration unavailable"
          description={state.error}
          onAction={loadUsers}
        />
      ) : (
        <>
          <DataTable columns={columns} rows={state.data.items} />
          <Pagination pagination={state.data.pagination} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={modalOpen}
        title="Create user"
        description="Create an administrative or technician account directly in the centralized backend."
        onClose={() => setModalOpen(false)}
      >
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit(onSubmit)}>
          <Field
            className="md:col-span-2"
            label="Full name"
            htmlFor="user-full-name"
            error={errors.fullName?.message}
          >
            <Input id="user-full-name" {...register("fullName")} />
          </Field>

          <Field label="Email" htmlFor="user-email" error={errors.email?.message}>
            <Input id="user-email" type="email" {...register("email")} />
          </Field>

          <Field label="Password" htmlFor="user-password" error={errors.password?.message}>
            <Input id="user-password" type="password" {...register("password")} />
          </Field>

          <Field label="Role" htmlFor="user-role">
            <Select id="user-role" {...register("role")}>
              <option value={roles.TECHNICIAN}>Technician</option>
              <option value={roles.ADMIN}>Admin</option>
            </Select>
          </Field>

          <Field label="Initial status" htmlFor="user-active">
            <Select id="user-active" {...register("active")}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </Field>

          <div className="md:col-span-2 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Create user
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleUser)}
        title={toggleUser?.active ? "Deactivate user?" : "Activate user?"}
        description={
          toggleUser
            ? `This will update ${toggleUser.fullName}'s access state in the backend.`
            : ""
        }
        confirmLabel={toggleUser?.active ? "Deactivate" : "Activate"}
        confirmVariant={toggleUser?.active ? "danger" : "primary"}
        onConfirm={handleToggle}
        onClose={() => setToggleUser(null)}
      />
    </div>
  );
}
