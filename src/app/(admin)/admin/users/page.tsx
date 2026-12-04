"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  MoreHorizontal,
  UserPlus,
  Mail,
  Shield,
  ShieldCheck,
  Edit,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CircleDollarSign,
  Banknote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { PageLoader } from "@/components/ui/page-loader";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { adminApi } from "@/lib/api/admin";
import { getInitials, formatDate } from "@/lib/utils";
import type { User, UserRole } from "@/types";

type AdminUsersQueryData = {
  data: User[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
};

const roleColors: Record<string, string> = {
  admin: "bg-red-100 text-red-800",
  instructor: "bg-blue-100 text-blue-800",
  user: "bg-[#F1F5FB] text-[#0B1A44]",
};

const statusColors: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  inactive: "bg-[#F1F5FB] text-[#0B1A44]",
  suspended: "bg-red-100 text-red-800",
};

export default function UsersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [portalAccessFilter, setPortalAccessFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ name: "", email: "", role: "user" as UserRole });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user" as UserRole,
    network: "",
  });
  const [exporting, setExporting] = useState(false);
  const [sendEmailDialogOpen, setSendEmailDialogOpen] = useState(false);
  const [sendEmailTarget, setSendEmailTarget] = useState<User | null>(null);
  const [bulkEmailDialogOpen, setBulkEmailDialogOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({ subject: "", body: "" });

  // Fetch users from API
  const { data: usersResponse, isLoading } = useQuery({
    queryKey: ["admin-users", page, searchQuery, roleFilter, portalAccessFilter],
    queryFn: () => adminApi.getUsers({
      page,
      limit: 10,
      search: searchQuery || undefined,
      role: roleFilter !== "all" ? (roleFilter as UserRole) : undefined,
      portalAccess: portalAccessFilter !== "all" ? portalAccessFilter : undefined,
    }),
  });

  const users = usersResponse?.data || [];
  const pagination = usersResponse?.pagination;

  const updateUserInAdminUsersCache = (updatedUser: User) => {
    queryClient.setQueriesData(
      { queryKey: ["admin-users"] },
      (oldData: AdminUsersQueryData | undefined) => {
        if (!oldData?.data) return oldData;

        return {
          ...oldData,
          data: oldData.data.map((user) =>
            user._id === updatedUser._id ? { ...user, ...updatedUser } : user
          ),
        };
      }
    );
  };

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<User> }) =>
      adminApi.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setEditDialogOpen(false);
      setSelectedUser(null);
      toast({ title: "User updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update user", variant: "destructive" });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setDeleteDialogOpen(false);
      setUserToDelete(null);
      toast({ title: "User deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete user", variant: "destructive" });
    },
  });

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditForm({ name: user.name || "", email: user.email || "", role: user.role });
    setEditDialogOpen(true);
  };

  const handleUpdateUser = () => {
    if (!selectedUser) return;
    updateUserMutation.mutate({
      id: selectedUser._id,
      data: {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        role: editForm.role,
      },
    });
  };

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: (data: typeof newUserForm) =>
      adminApi.createUser({
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role,
        network: data.network || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setAddUserDialogOpen(false);
      setNewUserForm({ name: "", email: "", password: "", role: "user", network: "" });
      toast({ title: "User created successfully" });
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      const msg = err?.response?.data?.error || "Failed to create user";
      toast({ title: msg, variant: "destructive" });
    },
  });

  const handleAddUser = () => {
    if (!newUserForm.name.trim() || !newUserForm.email.trim() || !newUserForm.password) {
      toast({ title: "Name, email and password are required", variant: "destructive" });
      return;
    }
    createUserMutation.mutate(newUserForm);
  };

  // Verify user mutation
  const verifyUserMutation = useMutation({
    mutationFn: (id: string) => adminApi.verifyUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast({ title: "User verified successfully" });
    },
    onError: () => {
      toast({ title: "Failed to verify user", variant: "destructive" });
    },
  });

  const handleVerifyUser = (userId: string) => {
    verifyUserMutation.mutate(userId);
  };

  // Waive portal access payment
  const waivePortalAccessMutation = useMutation({
    mutationFn: (id: string) => adminApi.waivePortalAccess(id),
    onSuccess: (response) => {
      if (response.data) {
        updateUserInAdminUsersCache(response.data);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast({ title: "Portal access granted. User can now access the app." });
    },
    onError: () => {
      toast({ title: "Failed to waive payment", variant: "destructive" });
    },
  });

  const handleWaivePortalAccess = (userId: string) => {
    waivePortalAccessMutation.mutate(userId);
  };

  const revokePortalAccessMutation = useMutation({
    mutationFn: (id: string) => adminApi.revokePortalAccess(id),
    onSuccess: (response) => {
      if (response.data) {
        updateUserInAdminUsersCache(response.data);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast({ title: "Portal access revoked. User must complete portal access again." });
    },
    onError: () => {
      toast({ title: "Failed to revoke portal access", variant: "destructive" });
    },
  });

  const handleRevokePortalAccess = (userId: string) => {
    revokePortalAccessMutation.mutate(userId);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await adminApi.exportUsers({
        page: 1,
        limit: 5000,
        search: searchQuery || undefined,
        role: roleFilter !== "all" ? (roleFilter as UserRole) : undefined,
        portalAccess: portalAccessFilter !== "all" ? portalAccessFilter : undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `users-export-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Export downloaded" });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const sendEmailToUserMutation = useMutation({
    mutationFn: ({ id, subject, body }: { id: string; subject: string; body: string }) =>
      adminApi.sendEmailToUser(id, { subject, body }),
    onSuccess: () => {
      setSendEmailDialogOpen(false);
      setSendEmailTarget(null);
      setEmailForm({ subject: "", body: "" });
      toast({ title: "Email sent successfully" });
    },
    onError: (err: { response?: { data?: { message?: string } }; message?: string }) => {
      toast({
        title: err.response?.data?.message || err.message || "Failed to send email",
        variant: "destructive",
      });
    },
  });

  const bulkEmailMutation = useMutation({
    mutationFn: (data: { userIds: string[]; subject: string; body: string }) =>
      adminApi.sendBulkEmail(data),
    onSuccess: (data) => {
      setBulkEmailDialogOpen(false);
      setSelectedUsers([]);
      setEmailForm({ subject: "", body: "" });
      const sent = data?.data?.sent ?? 0;
      const total = data?.data?.total ?? 0;
      toast({ title: `Email sent to ${sent} of ${total} users` });
    },
    onError: (err: { response?: { data?: { message?: string } }; message?: string }) => {
      toast({
        title: err.response?.data?.message || err.message || "Bulk email failed",
        variant: "destructive",
      });
    },
  });

  const openSendEmailToUser = (user: User) => {
    setSendEmailTarget(user);
    setEmailForm({ subject: "", body: "" });
    setSendEmailDialogOpen(true);
  };

  const handleSendEmailSubmit = () => {
    if (!sendEmailTarget || !emailForm.subject.trim() || !emailForm.body.trim()) return;
    sendEmailToUserMutation.mutate({
      id: sendEmailTarget._id,
      subject: emailForm.subject.trim(),
      body: emailForm.body.trim(),
    });
  };

  const handleBulkEmailSubmit = () => {
    if (selectedUsers.length === 0 || !emailForm.subject.trim() || !emailForm.body.trim()) return;
    bulkEmailMutation.mutate({
      userIds: selectedUsers,
      subject: emailForm.subject.trim(),
      body: emailForm.body.trim(),
    });
  };

  const handleDeleteUser = (user: User) => {
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteUser = () => {
    if (userToDelete) {
      deleteUserMutation.mutate(userToDelete._id);
    }
  };

  const toggleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map((u) => u._id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((uid) => uid !== id) : [...prev, id]
    );
  };

  // Compute stats from real data (current page/filter)
  const totalUsers = pagination?.total || 0;
  const activeUsers = users.filter((u) => u.isVerified).length;
  const instructorCount = users.filter((u) => u.role === "instructor").length;
  const pendingVerification = users.filter((u) => !u.isVerified).length;
  const portalPaidCount = users.filter((u) => u.portalAccessPaidAt).length;
  const portalUnpaidCount = users.filter((u) => !u.portalAccessPaidAt).length;

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="text-3xl font-light text-foreground">{totalUsers}</div>
            <p className="text-sm font-medium uppercase tracking-wide text-[#3D4A68] mt-1">Total Users</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="text-3xl font-light text-green-600">{activeUsers}</div>
            <p className="text-sm font-medium uppercase tracking-wide text-[#3D4A68] mt-1">Verified Users</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="text-3xl font-light text-blue-600">{instructorCount}</div>
            <p className="text-sm font-medium uppercase tracking-wide text-[#3D4A68] mt-1">Instructors</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="text-3xl font-light text-[#0052CC]">{pendingVerification}</div>
            <p className="text-sm font-medium uppercase tracking-wide text-[#3D4A68] mt-1">Pending Action</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="text-3xl font-light text-emerald-600">{portalPaidCount}</div>
            <p className="text-sm font-medium uppercase tracking-wide text-[#3D4A68] mt-1">Portal paid (this page)</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="text-3xl font-light text-[#0052CC]">{portalUnpaidCount}</div>
            <p className="text-sm font-medium uppercase tracking-wide text-[#3D4A68] mt-1">Portal unpaid (this page)</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Actions */}
      <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <CardTitle className="font-heading text-lg">User Management</CardTitle>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                onClick={() => setAddUserDialogOpen(true)}
                size="sm"
                className="rounded-xl bg-[#0052CC] hover:bg-[#003D99] text-white ml-auto"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add User
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm"
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#3D4A68]" />
              <Input
                placeholder="Search users by name or email..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="pl-9 rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-muted/20 focus:bg-background"
              />
            </div>
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                setRoleFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full md:w-[200px] rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-muted/20">
                <SelectValue placeholder="Filter by Role" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="instructor">Instructor</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={portalAccessFilter}
              onValueChange={(value: "all" | "paid" | "unpaid") => {
                setPortalAccessFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full md:w-[200px] rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-muted/20">
                <SelectValue placeholder="Portal access" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="paid">Portal paid</SelectItem>
                <SelectItem value="unpaid">Portal unpaid</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Bulk Actions */}
          {selectedUsers.length > 0 && (
            <div className="flex items-center gap-3 mb-6 p-3 bg-primary/5 border border-primary/20 rounded-lg">
              <span className="text-sm font-medium px-2">
                {selectedUsers.length} users selected
              </span>
              <div className="h-4 w-px bg-border mx-2" />
              <Button
                variant="ghost"
                size="sm"
                className="rounded-lg h-8 text-[#3D4A68] hover:text-foreground"
                onClick={() => {
                  setEmailForm({ subject: "", body: "" });
                  setBulkEmailDialogOpen(true);
                }}
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Email
              </Button>
            </div>
          )}

          {/* Table */}
          <div className="border border-[#0B1A44]/10 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 border-[#0B1A44]/10 hover:bg-muted/30">
                    <TableHead className="w-[50px] pl-6">
                      <Checkbox
                        checked={
                          selectedUsers.length === users.length &&
                          users.length > 0
                        }
                        onCheckedChange={toggleSelectAll}
                        className="hit-area rounded-lg border-muted-foreground/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                    </TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">User</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Role</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Status</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Portal access</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Joined</TableHead>
                    <TableHead className="w-[50px] pr-6"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-[#3D4A68]">
                        No users found matching your criteria
                      </TableCell>
                    </TableRow>
                  ) : (
                    users.map((user) => (
                      <TableRow key={user._id} className="border-[#0B1A44]/10 hover:bg-muted/10 transition-colors">
                        <TableCell className="pl-6">
                          <Checkbox
                            checked={selectedUsers.includes(user._id)}
                            onCheckedChange={() => toggleSelect(user._id)}
                            className="hit-area rounded-lg border-muted-foreground/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-4">
                            <Avatar className="h-10 w-10 border border-[#0B1A44]/10 rounded-lg">
                              {user.avatar && <AvatarImage src={user.avatar} className="rounded-lg" />}
                              <AvatarFallback className="rounded-lg bg-muted font-medium text-xs">
                                {getInitials(user.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-sm">{user.name}</p>
                              <p className="text-xs text-[#3D4A68] mt-0.5">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`rounded-lg uppercase text-[10px] tracking-wide font-bold h-6 ${user.role === 'admin' ? 'border-red-200 bg-red-50 text-red-700' :
                              user.role === 'instructor' ? 'border-blue-200 bg-blue-50 text-blue-700' :
                                'border-[#0B1A44]/10 bg-muted/50 text-[#3D4A68]'
                            }`}>
                            {user.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.isVerified ? (
                            <div className="flex items-center gap-2 text-green-600 text-xs font-medium uppercase tracking-wide">
                              <ShieldCheck className="h-4 w-4" />
                              <span>Verified</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-[#0052CC] text-xs font-medium uppercase tracking-wide">
                              <Shield className="h-4 w-4" />
                              <span>Pending</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.portalAccessPaidAt ? (
                            <div className="flex items-center gap-2 text-emerald-600 text-xs font-medium uppercase tracking-wide">
                              <CircleDollarSign className="h-4 w-4" />
                              <span>Paid</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-[#0052CC] text-xs font-medium uppercase tracking-wide">
                              <Banknote className="h-4 w-4" />
                              <span>Not paid</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-[#3D4A68] font-mono">
                          {formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell className="pr-6">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="hit-area h-8 w-8 rounded-lg hover:bg-muted">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                              <DropdownMenuLabel className="font-heading font-bold text-xs uppercase tracking-wider">Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleEditUser(user)} className="rounded-lg cursor-pointer">
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Role
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="rounded-lg cursor-pointer"
                                onClick={() => openSendEmailToUser(user)}
                              >
                                <Mail className="h-4 w-4 mr-2" />
                                Send Email
                              </DropdownMenuItem>
                              {!user.isVerified && (
                                <DropdownMenuItem
                                  onClick={() => handleVerifyUser(user._id)}
                                  disabled={verifyUserMutation.isPending}
                                  className="rounded-lg cursor-pointer"
                                >
                                  {verifyUserMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <ShieldCheck className="h-4 w-4 mr-2" />
                                  )}
                                  Verify User
                                </DropdownMenuItem>
                              )}
                              {!user.portalAccessPaidAt ? (
                                <DropdownMenuItem
                                  onClick={() => handleWaivePortalAccess(user._id)}
                                  disabled={waivePortalAccessMutation.isPending}
                                  className="rounded-lg cursor-pointer"
                                >
                                  {waivePortalAccessMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <Banknote className="h-4 w-4 mr-2" />
                                  )}
                                  Waive portal payment
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onClick={() => handleRevokePortalAccess(user._id)}
                                  disabled={revokePortalAccessMutation.isPending}
                                  className="rounded-lg cursor-pointer"
                                >
                                  {revokePortalAccessMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <CircleDollarSign className="h-4 w-4 mr-2" />
                                  )}
                                  Revoke portal access
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive rounded-lg cursor-pointer"
                                onClick={() => handleDeleteUser(user)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Pagination */}
          {pagination && (
            <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4">
              <p className="text-xs text-[#3D4A68] uppercase tracking-wide font-medium">
                Showing <span className="text-foreground">{users.length}</span> of <span className="text-foreground">{pagination.total}</span> users
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="rounded-lg h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-mono mx-2">
                  Page {pagination.page} / {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasMore}
                  onClick={() => setPage(page + 1)}
                  className="rounded-lg h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
        <DialogContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Add User</DialogTitle>
            <DialogDescription>
              Create a new user account. They will be able to sign in with the email and password you set.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Name</Label>
              <Input
                value={newUserForm.name}
                onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                placeholder="Full name"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Email</Label>
              <Input
                type="email"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                placeholder="email@example.com"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Password</Label>
              <Input
                type="password"
                value={newUserForm.password}
                onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                placeholder="Min 8 chars, 1 upper, 1 lower, 1 number"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Role</Label>
              <Select
                value={newUserForm.role}
                onValueChange={(v) => setNewUserForm({ ...newUserForm, role: v as UserRole })}
              >
                <SelectTrigger className="rounded-xl border-[#0B1A44]/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Network (optional)</Label>
              <Input
                value={newUserForm.network}
                onChange={(e) => setNewUserForm({ ...newUserForm, network: e.target.value })}
                placeholder="e.g. REON, TNI"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddUserDialogOpen(false)} className="rounded-xl border-[#0B1A44]/10">
              Cancel
            </Button>
            <Button
              onClick={handleAddUser}
              disabled={createUserMutation.isPending}
              className="rounded-lg bg-[#0052CC] hover:bg-[#003D99]"
            >
              {createUserMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Edit User</DialogTitle>
            <DialogDescription>
              Update name, email, or role for this user.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="Full name"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Email</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                placeholder="email@example.com"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Role</Label>
              <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v as UserRole })}>
                <SelectTrigger className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
              Cancel
            </Button>
            <Button
              onClick={handleUpdateUser}
              disabled={updateUserMutation.isPending}
              className="rounded-lg"
            >
              {updateUserMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading">Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold text-foreground">&quot;{userToDelete?.name}&quot;</span>?
              <br /><br />
              This action cannot be undone. It will permanently remove:
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Personal profile and settings</li>
                <li>Course enrollments and progress</li>
                <li>Generated certificates</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteUser}
              className="bg-destructive hover:bg-destructive/90 rounded-lg text-destructive-foreground"
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Send Email (single user) Dialog */}
      <Dialog
        open={sendEmailDialogOpen}
        onOpenChange={(open) => {
          setSendEmailDialogOpen(open);
          if (!open) setSendEmailTarget(null);
        }}
      >
        <DialogContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Send Email</DialogTitle>
            <DialogDescription>
              Send an email to {sendEmailTarget?.name} ({sendEmailTarget?.email}).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Subject</Label>
              <Input
                value={emailForm.subject}
                onChange={(e) => setEmailForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="Email subject"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Message</Label>
              <Textarea
                value={emailForm.body}
                onChange={(e) => setEmailForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Your message..."
                rows={5}
                className="rounded-xl border-[#0B1A44]/10 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSendEmailDialogOpen(false)} className="rounded-xl border-[#0B1A44]/10">
              Cancel
            </Button>
            <Button
              onClick={handleSendEmailSubmit}
              disabled={sendEmailToUserMutation.isPending || !emailForm.subject.trim() || !emailForm.body.trim()}
              className="rounded-lg bg-[#0052CC] hover:bg-[#003D99]"
            >
              {sendEmailToUserMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Email Dialog */}
      <Dialog open={bulkEmailDialogOpen} onOpenChange={setBulkEmailDialogOpen}>
        <DialogContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Send Email to {selectedUsers.length} Users</DialogTitle>
            <DialogDescription>
              Compose a message to send to all selected users. Each will receive the same email.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Subject</Label>
              <Input
                value={emailForm.subject}
                onChange={(e) => setEmailForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="Email subject"
                className="rounded-xl border-[#0B1A44]/10"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wide">Message</Label>
              <Textarea
                value={emailForm.body}
                onChange={(e) => setEmailForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Your message..."
                rows={5}
                className="rounded-xl border-[#0B1A44]/10 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkEmailDialogOpen(false)} className="rounded-xl border-[#0B1A44]/10">
              Cancel
            </Button>
            <Button
              onClick={handleBulkEmailSubmit}
              disabled={bulkEmailMutation.isPending || !emailForm.subject.trim() || !emailForm.body.trim()}
              className="rounded-lg bg-[#0052CC] hover:bg-[#003D99]"
            >
              {bulkEmailMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
              Send to {selectedUsers.length} users
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
