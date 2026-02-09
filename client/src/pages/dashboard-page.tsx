import { useDashboardStats } from "@/hooks/use-inventory";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, AlertTriangle, XCircle, ArrowRight, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function DashboardPage() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // Mock chart data - in a real app this would come from API history
  const chartData = [
    { name: 'Mon', items: 400 },
    { name: 'Tue', items: 300 },
    { name: 'Wed', items: 550 },
    { name: 'Thu', items: 450 },
    { name: 'Fri', items: 600 },
    { name: 'Sat', items: 350 },
    { name: 'Sun', items: 200 },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Items"
          value={stats?.totalItems || 0}
          icon={Package}
          color="text-primary"
          bg="bg-primary/10"
          description="Total products in inventory"
        />
        <StatsCard
          title="Total Value"
          value={`$${(stats?.totalValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="text-primary"
          bg="bg-primary/10"
          description="Total inventory value"
        />
        <StatsCard
          title="Low Stock"
          value={stats?.lowStockItems || 0}
          icon={AlertTriangle}
          color="text-amber-500"
          bg="bg-amber-500/10"
          description="Items below reorder level"
        />
        <StatsCard
          title="Out of Stock"
          value={stats?.outOfStockItems || 0}
          icon={XCircle}
          color="text-destructive"
          bg="bg-destructive/10"
          description="Items needing immediate attention"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Recent Activity */}
        <Card className="col-span-4 shadow-sm border-border/60">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {stats?.recentActivity.length === 0 ? (
                <p className="text-muted-foreground text-sm">No recent activity.</p>
              ) : (
                stats?.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center">
                    <div className={`
                      h-9 w-9 rounded-full flex items-center justify-center border mr-4
                      ${activity.type === 'in' ? 'bg-primary/10 border-primary/20 text-primary' : 
                        activity.type === 'out' ? 'bg-destructive/10 border-destructive/20 text-destructive' :
                        'bg-muted border-border text-muted-foreground'}
                    `}>
                      <ArrowRight className={`h-4 w-4 ${activity.type === 'in' ? 'rotate-180' : ''}`} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {activity.item.name}
                        <span className="text-muted-foreground ml-2 text-xs font-normal">({activity.item.sku})</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.user.username} {activity.type === 'in' ? 'added' : 'removed'} {Math.abs(activity.quantity)} units
                      </p>
                    </div>
                    <div className="ml-auto font-medium text-xs text-muted-foreground">
                      {format(new Date(activity.createdAt!), 'MMM d, h:mm a')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Analytics Chart */}
        <Card className="col-span-3 shadow-sm border-border/60">
          <CardHeader>
            <CardTitle>Weekly Movement</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: 'transparent'}}
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="items" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatsCard({ title, value, icon: Icon, color, bg, description }: any) {
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200 border-border/60">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={`p-2 rounded-lg ${bg}`}>
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold font-display">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-7">
        <Skeleton className="col-span-4 h-[400px] rounded-xl" />
        <Skeleton className="col-span-3 h-[400px] rounded-xl" />
      </div>
    </div>
  );
}
