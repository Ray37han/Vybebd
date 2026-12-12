import { useState, useEffect, useMemo } from 'react';
import { LuSearch, LuPencil, LuTrash2, LuShield } from 'react-icons/lu';
import { adminAPI } from '../../api';
import { useAuthStore } from '../../store';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const currentUser = useAuthStore((s) => s.user);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getAllUsers();
      setUsers(res.data || res || []);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      const matchesQ =
        !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.phone?.includes(q);
      const matchesRole = !roleFilter || u.role === roleFilter;
      return matchesQ && matchesRole;
    });
  }, [users, searchTerm, roleFilter]);

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;

    if (currentUser?._id === selectedUser._id && selectedUser.role !== 'admin') {
      if (!confirm('Warning: You are removing your own admin privileges. Continue?')) return;
    }

    setUpdating(true);
    try {
      await adminAPI.updateUser(selectedUser._id, {
        name: selectedUser.name,
        email: selectedUser.email,
        role: selectedUser.role,
      });
      toast.success('User updated');
      setSelectedUser(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user permanently?')) return;
    try {
      await adminAPI.deleteUser(id);
      toast.success('User deleted');
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 border border-subtle bg-surface p-4 justify-between">
        <div className="relative flex-1 max-w-md">
          <LuSearch className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, or phone..."
            aria-label="Search users"
            className="w-full min-h-[40px] pl-9 pr-3 bg-canvas border border-subtle text-sm rounded-control"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
          className="min-h-[40px] px-3 bg-canvas border border-subtle text-xs font-mono"
        >
          <option value="">All Roles ({users.length})</option>
          <option value="user">Collectors</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="border border-subtle bg-canvas overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface border-b border-grid font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">Trusted Devices</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle text-sm">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center font-mono text-xs text-ink-muted">
                  Loading user directory...
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u._id} className="hover:bg-surface/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{u.name}</p>
                    <p className="font-mono text-xs text-ink-muted">{u.email || u.phone}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs uppercase">{u.authProvider || 'local'}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    {u.trustedDevices?.length || 0}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.role === 'admin' ? 'vermilion' : 'neutral'}>
                      {u.role === 'admin' && <LuShield className="w-3 h-3" aria-hidden="true" />}
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                    {new Date(u.createdAt).toLocaleDateString('en-GB')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedUser({ ...u })}
                        aria-label={`Edit ${u.name}`}
                        className="min-w-[36px] min-h-[36px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                      >
                        <LuPencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(u._id)}
                        aria-label={`Delete ${u.name}`}
                        className="min-w-[36px] min-h-[36px] border border-subtle hover:border-status-danger hover:text-status-danger inline-flex items-center justify-center cursor-pointer"
                      >
                        <LuTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="Edit User Permissions"
        maxWidth="max-w-md"
      >
        {selectedUser && (
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <Input
              label="Name"
              value={selectedUser.name || ''}
              onChange={(e) => setSelectedUser({ ...selectedUser, name: e.target.value })}
            />
            <Input
              label="Email"
              value={selectedUser.email || ''}
              onChange={(e) => setSelectedUser({ ...selectedUser, email: e.target.value })}
            />
            <Select
              label="Role"
              value={selectedUser.role || 'user'}
              onChange={(e) => setSelectedUser({ ...selectedUser, role: e.target.value })}
            >
              <option value="user">user</option>
              <option value="admin">admin</option>
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setSelectedUser(null)}>Cancel</Button>
              <Button type="submit" variant="primary" loading={updating}>Save</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
