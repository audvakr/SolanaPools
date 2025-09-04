import { Card } from '@/components/ui/card';

interface SystemStatusProps {
  statuses: any[];
}

const statusIcons = {
  solana_rpc: 'fas fa-blockchain',
  rugcheck_api: 'fas fa-shield-alt',
  supabase_db: 'fas fa-database',
  jupiter_api: 'fas fa-exchange-alt',
  raydium_api: 'fas fa-water',
  background_jobs: 'fas fa-cogs'
};

const statusLabels = {
  solana_rpc: 'Solana RPC',
  rugcheck_api: 'RugCheck API',
  supabase_db: 'Supabase DB',
  jupiter_api: 'Jupiter API',
  raydium_api: 'Raydium API',
  background_jobs: 'Background Jobs'
};

export default function SystemStatus({ statuses }: SystemStatusProps) {
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'connected':
      case 'healthy':
        return { dotClass: 'status-safe', label: status === 'connected' ? 'Connected' : 'Healthy' };
      case 'warning':
      case 'rate_limited':
        return { dotClass: 'status-warning', label: 'Rate Limited' };
      case 'error':
      case 'disconnected':
        return { dotClass: 'status-danger', label: status === 'error' ? 'Error' : 'Disconnected' };
      case 'processing':
        return { dotClass: 'status-warning', label: 'Processing' };
      default:
        return { dotClass: 'status-warning', label: 'Unknown' };
    }
  };

  const getMetricValue = (service: any) => {
    if (service.service === 'background_jobs') {
      return `${service.requestCount} active`;
    }
    if (service.service === 'raydium_api') {
      return '99.8%'; // Uptime
    }
    if (service.latency) {
      return `${service.latency}ms`;
    }
    if (service.requestCount && service.requestLimit) {
      return `${service.requestCount}/${service.requestLimit}`;
    }
    return 'N/A';
  };

  return (
    <Card className="p-6" data-testid="system-status">
      <h3 className="text-lg font-semibold mb-4">System Status</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statuses.map((service) => {
          const statusInfo = getStatusInfo(service.status);
          return (
            <div 
              key={service.service} 
              className="flex items-center justify-between p-4 bg-muted/30 rounded-lg"
              data-testid={`status-${service.service}`}
            >
              <div className="flex items-center space-x-3">
                {service.service === 'background_jobs' ? (
                  <div className="loading-spinner"></div>
                ) : (
                  <div className={`status-dot ${statusInfo.dotClass}`}></div>
                )}
                <div>
                  <div className="text-sm font-medium" data-testid={`status-label-${service.service}`}>
                    {statusLabels[service.service as keyof typeof statusLabels] || service.service}
                  </div>
                  <div className="text-xs text-muted-foreground" data-testid={`status-state-${service.service}`}>
                    {statusInfo.label}
                  </div>
                </div>
              </div>
              <div className="text-sm font-medium" data-testid={`status-metric-${service.service}`}>
                {getMetricValue(service)}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
