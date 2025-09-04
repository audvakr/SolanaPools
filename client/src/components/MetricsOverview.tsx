import { Card } from '@/components/ui/card';
import { Coins, AlertTriangle, Waves, Activity } from 'lucide-react';

interface MetricsOverviewProps {
  metrics: any;
}

export default function MetricsOverview({ metrics }: MetricsOverviewProps) {
  if (!metrics) return null;

  const metricCards = [
    {
      title: "Total Tokens Monitored",
      value: metrics.totalTokens?.toLocaleString() || "0",
      subtext: "+23 new tokens today",
      subtextColor: "text-chart-1",
      icon: Coins,
      iconBg: "bg-primary/10",
      iconColor: "text-primary"
    },
    {
      title: "High Risk Detected", 
      value: metrics.highRiskTokens?.toLocaleString() || "0",
      subtext: `RugCheck score < ${metrics.threshold || 0.3}`,
      subtextColor: "text-muted-foreground",
      icon: AlertTriangle,
      iconBg: "bg-destructive/10",
      iconColor: "text-destructive"
    },
    {
      title: "Active Pools",
      value: metrics.activePools?.toLocaleString() || "0", 
      subtext: "94.2% uptime today",
      subtextColor: "text-chart-1",
      icon: Waves,
      iconBg: "bg-chart-1/10",
      iconColor: "text-chart-1"
    },
    {
      title: "API Requests",
      value: metrics.apiRequests?.toLocaleString() || "0",
      subtext: "Limit: 50,000/day",
      subtextColor: "text-muted-foreground",
      icon: Activity,
      iconBg: "bg-accent/10", 
      iconColor: "text-accent"
    }
  ];

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="metrics-overview">
      {metricCards.map((metric, index) => (
        <Card key={index} className="metric-card p-6" data-testid={`metric-card-${index}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{metric.title}</p>
              <p className={`text-2xl font-bold ${metric.title === 'High Risk Detected' ? 'text-destructive' : ''}`} data-testid={`metric-value-${index}`}>
                {metric.value}
              </p>
            </div>
            <div className={`w-12 h-12 ${metric.iconBg} rounded-lg flex items-center justify-center`}>
              <metric.icon className={`h-5 w-5 ${metric.iconColor}`} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            <span className={metric.subtextColor}>{metric.subtext.split(' ')[0]}</span> {metric.subtext.substring(metric.subtext.indexOf(' ') + 1)}
          </p>
        </Card>
      ))}
    </section>
  );
}
