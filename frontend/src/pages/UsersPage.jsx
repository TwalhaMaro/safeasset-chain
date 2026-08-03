import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import {
  createUser,
  getUserWalletStatus,
  listUsers,
  updateUserStatus,
  updateUserWallet
} from "@/api/users";
import { TransactionProgressModal } from "@/components/blockchain/TransactionProgressModal";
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
import {
  authorizeTechnicianOnChain,
  revokeTechnicianOnChain
} from "@/lib/blockchain";
import { getErrorMessage } from "@/lib/api";
import { blockchainEnabled } from "@/lib/constants";
import { formatAddress, formatDateTime } from "@/lib/formatters";
import { roles } from "@/lib/constants";
import { useToast } from "@/providers/ToastProvider";

const schema = z.object({
  fullName: z.string().min(2, "Full name is required."),
  email: z.string().email("Enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum([roles.ADMIN, roles.TECHNICIAN]),
  active: z.enum(["true", "false"])
});

const walletSchema = z.object({
  walletAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/, "Enter a valid Ethereum wallet address.")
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
  const [walletUser, setWalletUser] = useState(null);
  const [progress, setProgress] = useState({
    open: false,
    stepLabel: "",
    transactionHash: "",
    error: ""
  });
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
  const {
    register: registerWallet,
    handleSubmit: handleWalletSubmit,
    reset: resetWalletForm,
    formState: { errors: walletErrors, isSubmitting: isSubmittingWallet }
  } = useForm({
    resolver: zodResolver(walletSchema),
    defaultValues: {
      walletAddress: ""
    }
  });

  const loadUsers = useCallback(async () => {
    setState((current) => ({ ...current, isLoading: true, error: "" }));
    try {
      const data = await listUsers({ page, pageSize: 10 });
      const walletStatuses = await Promise.all(
        data.items.map(async (user) => {
          try {
            return await getUserWalletStatus(user.id);
          } catch {
            return {
              enabled: blockchainEnabled,
              user,
              ownerWallet: null,
              onChainAuthorized: false,
              matchesOwnerWallet: false
            };
          }
        })
      );
      const statusMap = new Map(walletStatuses.map((status) => [status.user.id, status]));
      setState({
        isLoading: false,
        error: "",
        data: {
          ...data,
          items: data.items.map((user) => ({
            ...user,
            walletStatus: statusMap.get(user.id)
          }))
        }
      });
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

  async function onWalletSubmit(values) {
    if (!walletUser) {
      return;
    }

    try {
      await updateUserWallet(walletUser.id, {
        walletAddress: values.walletAddress
      });
      success("Wallet address saved.");
      setWalletUser(null);
      resetWalletForm();
      await loadUsers();
    } catch (error) {
      showError(getErrorMessage(error, "Wallet address could not be saved."));
    }
  }

  async function handleOnChainAuthorization(user, mode) {
    if (!user.walletAddress) {
      showError("Save a wallet address before requesting on-chain authorization.");
      return;
    }

    try {
      setProgress({
        open: true,
        stepLabel:
          mode === "authorize"
            ? "Requesting technician authorization in MetaMask."
            : "Requesting technician revocation in MetaMask.",
        transactionHash: "",
        error: ""
      });

      const transaction =
        mode === "authorize"
          ? await authorizeTechnicianOnChain(user.walletAddress)
          : await revokeTechnicianOnChain(user.walletAddress);

      setProgress((current) => ({
        ...current,
        stepLabel: "Waiting for Sepolia confirmation.",
        transactionHash: transaction.hash
      }));

      await transaction.wait();
      setProgress((current) => ({
        ...current,
        stepLabel:
          mode === "authorize"
            ? "Technician authorization confirmed on Sepolia."
            : "Technician revocation confirmed on Sepolia."
      }));

      success(
        mode === "authorize"
          ? "Technician authorized on Sepolia."
          : "Technician revoked on Sepolia."
      );
      await loadUsers();
    } catch (error) {
      setProgress((current) => ({
        ...current,
        error: getErrorMessage(error, "The Sepolia wallet action could not be completed.")
      }));
      showError(getErrorMessage(error, "The Sepolia wallet action could not be completed."));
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
      key: "walletAddress",
      header: "Wallet",
      render: (row) => (
        <div>
          <p className="font-semibold text-app-ink">
            {row.walletAddress ? formatAddress(row.walletAddress) : "Not saved"}
          </p>
          <p className="mt-1 text-xs text-app-muted">
            {row.walletStatus?.matchesOwnerWallet ? "Matches contract owner wallet" : "Local public wallet"}
          </p>
        </div>
      )
    },
    {
      key: "walletStatus",
      header: "On-chain",
      render: (row) => (
        <StatusBadge
          status={row.walletStatus?.onChainAuthorized ? "CONFIRMED" : "NOT_ANCHORED"}
        />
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
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="min-h-9 px-3"
            onClick={() => setToggleUser(row)}
          >
            {row.active ? "Deactivate" : "Activate"}
          </Button>
          <Button
            variant="secondary"
            className="min-h-9 px-3"
            onClick={() => {
              setWalletUser(row);
              resetWalletForm({
                walletAddress: row.walletAddress || ""
              });
            }}
          >
            Save wallet
          </Button>
          {blockchainEnabled && row.walletAddress ? (
            <Button
              variant={row.walletStatus?.onChainAuthorized ? "danger" : "primary"}
              className="min-h-9 px-3"
              onClick={() =>
                handleOnChainAuthorization(
                  row,
                  row.walletStatus?.onChainAuthorized ? "revoke" : "authorize"
                )
              }
            >
              {row.walletStatus?.onChainAuthorized ? "Revoke on chain" : "Authorize on chain"}
            </Button>
          ) : null}
        </div>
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

      <Modal
        open={Boolean(walletUser)}
        title={walletUser ? `Save wallet for ${walletUser.fullName}` : "Save wallet"}
        description="Store the technician or administrator public wallet address locally. The private key must remain in MetaMask only."
        onClose={() => setWalletUser(null)}
      >
        <form className="grid gap-4" onSubmit={handleWalletSubmit(onWalletSubmit)}>
          <Field label="Wallet address" htmlFor="user-wallet-address" error={walletErrors.walletAddress?.message}>
            <Input id="user-wallet-address" {...registerWallet("walletAddress")} />
          </Field>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setWalletUser(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmittingWallet}>
              Save wallet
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

      <TransactionProgressModal
        open={progress.open}
        title="Sepolia wallet action"
        description="MetaMask signs the authorization transaction, then Sepolia confirms the state change for the selected wallet."
        stepLabel={progress.stepLabel || "Waiting to begin."}
        transactionHash={progress.transactionHash}
        error={progress.error}
        onClose={() =>
          setProgress({
            open: false,
            stepLabel: "",
            transactionHash: "",
            error: ""
          })
        }
      />
    </div>
  );
}
