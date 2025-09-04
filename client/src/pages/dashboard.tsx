import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/hooks/useWebSocket';
import { api } from '@/lib/api';
import { queryClient } from '@/lib/queryClient';
import MetricsOverview from '@/components/MetricsOverview';
import TokenDataTable from '@/components/TokenDataTable';
import ChartsSection from '@/components/ChartsSection';
import SystemStatus from '@/components/SystemStatus';
import TokenModal from '@/components/TokenModal';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChartLine, Search, RefreshCw, Download, Settings } from 'lucide-react';

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('24h');
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { isConnected, lastMessage } = useWebSocket();

  // Queries
  const { data: tokens, isLoading: tokensLoading } = useQuery({
    queryKey: ['/api/tokens', { riskFilter, timeFilter, search: searchQuery }],
    queryFn: () => api.tokens.list({ riskLevel: riskFilter, timeFilter, search: searchQuery }),
  });

  const { data: metrics } = useQuery({
    queryKey: ['/api/metrics'],
    queryFn: () => api.metrics.get(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: systemStatus } = useQuery({
    queryKey: ['/api/system-status'],
    queryFn: () => api.systemStatus.get(),
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      switch (lastMessage.type) {
        case 'new_token':
        case 'token_updated':
        case 'token_deleted':
        case 'data_updated':
          // Invalidate relevant queries to refresh data
          queryClient.invalidateQueries({ queryKey: ['/api/tokens'] });
          queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
          break;
      }
    }
  }, [lastMessage]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await api.refresh();
      queryClient.invalidateQueries({ queryKey: ['/api/tokens'] });
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExport = () => {
    if (tokens && tokens.length > 0) {
      const csv = [
        'Address,Name,Symbol,Risk Score,Market Cap,Liquidity,Holders,Created',
        ...tokens.map((token: any) => 
          `${token.address},${token.name},${token.symbol},${token.rugcheckScore},${token.marketCap || ''},${token.liquidity || ''},${token.holders || ''},${token.createdAt}`
        )
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `solana-tokens-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border" data-testid="app-header">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <ChartLine className="h-4 w-4 text-primary-foreground" />
                </div>
                <h1 className="text-xl font-bold">Solana Token Monitor</h1>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <div className={`status-dot ${isConnected ? 'status-safe' : 'status-danger'} pulse-animation`}></div>
                <span data-testid="connection-status">
                  {isConnected ? 'Connected to Solana RPC' : 'Disconnected'}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm text-muted-foreground">
                Last Update: <span className="font-mono" data-testid="last-update-time">
                  {new Date().toLocaleTimeString()}
                </span>
              </div>
              <Button variant="ghost" size="sm" data-testid="button-settings">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Metrics Overview */}
        <MetricsOverview metrics={metrics} />

        {/* Filters and Controls */}
        <Card className="p-6" data-testid="filters-section">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search by token name, symbol, or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-80"
                  data-testid="input-search"
                />
              </div>
              
              <Select value={riskFilter} onValueChange={setRiskFilter} data-testid="select-risk-filter">
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Risk Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risk Levels</SelectItem>
                  <SelectItem value="high">High Risk Only</SelectItem>
                  <SelectItem value="medium">Medium Risk</SelectItem>
                  <SelectItem value="low">Low Risk</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={timeFilter} onValueChange={setTimeFilter} data-testid="select-time-filter">
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Time Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24h">Last 24 Hours</SelectItem>
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex gap-2">
              <Button 
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2"
                data-testid="button-refresh"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              
              <Button 
                variant="secondary"
                onClick={handleExport}
                className="flex items-center gap-2"
                data-testid="button-export"
              >
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </Card>

        {/* Token Data Table */}
        <TokenDataTable 
          tokens={tokens || []}
          isLoading={tokensLoading}
          onTokenSelect={setSelectedToken}
        />

        {/* Charts Section */}
        <ChartsSection tokens={tokens || []} />

        {/* System Status */}
        <SystemStatus statuses={systemStatus || []} />
      </main>

      {/* Token Details Modal */}
      <TokenModal
        tokenAddress={selectedToken}
        isOpen={!!selectedToken}
        onClose={() => setSelectedToken(null)}
      />
    </div>
  );
}
