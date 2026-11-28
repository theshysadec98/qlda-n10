import { PageHeader } from '@/components/PageHeader'
import { QueryGate } from '@/components/QueryGate'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAdminData } from '../hooks'
import { auditRows } from '../lib'
import { AuditTable } from './AuditTable'
import { PermissionMatrix } from './PermissionMatrix'
import { UsersTable } from './UsersTable'

/** Admin console: users & roles, the permission matrix and the audit log. */
export function AdminTabs() {
  const state = useAdminData()
  return (
    <>
      <PageHeader title="Quản trị" description="Người dùng, phân quyền theo vai trò và nhật ký thao tác." />
      <QueryGate state={state}>
        {({ users, logs }) => (
          <Tabs defaultValue="users" className="space-y-4">
            <TabsList>
              <TabsTrigger value="users">Người dùng</TabsTrigger>
              <TabsTrigger value="permissions">Phân quyền</TabsTrigger>
              <TabsTrigger value="audit">Nhật ký</TabsTrigger>
            </TabsList>
            <TabsContent value="users">
              <UsersTable users={users} />
            </TabsContent>
            <TabsContent value="permissions">
              <PermissionMatrix />
            </TabsContent>
            <TabsContent value="audit">
              <AuditTable rows={auditRows(logs, users)} />
            </TabsContent>
          </Tabs>
        )}
      </QueryGate>
    </>
  )
}
