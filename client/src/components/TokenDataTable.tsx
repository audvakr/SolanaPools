import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Bookmark, Trash2, ArrowUpDown, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';
import { queryClient } from '@/lib/queryClient';

interface TokenDataTableProps {
  tokens: any[];
  isLoading: boolean;
  onTokenSelect: (address: string) => void;
}

export default function TokenDataTable({ tokens, isLoading, onTokenSelect }: TokenDataTableProps) {
  const [sortField, setSortField] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { toast } = useToast();

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleDeleteToken = async (address: string) => {
    try {
      await api.tokens.delete(address);
      queryClient.invalidateQueries({ queryKey: ['/api/tokens'] });
      toast({
        title: "Token removed",
        description: "Token has been removed from monitoring",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove token",
        variant: "destructive",
      });
    }
  };

  const getRiskLevel = (score: string) => {
    const numScore = parseFloat(score);
    if (numScore < 0.3) return { label: 'HIGH RISK', color: 'destructive', dotClass: 'status-danger' };
    if (numScore < 0.7) return { label: 'MEDIUM', color: 'warning', dotClass: 'status-warning' };
    return { label: 'LOW RISK', color: 'success', dotClass: 'status-safe' };
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const created = new Date(date);
    const diffInHours = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return created.toLocaleDateString();
  };

  // Sort tokens
  const sortedTokens = [...tokens].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    
    // Handle numeric fields
    if (['rugcheckScore', 'marketCap', 'liquidity', 'holders'].includes(sortField)) {
      aVal = parseFloat(aVal) || 0;
      bVal = parseFloat(bVal) || 0;
    }
    
    if (sortDirection === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  // Paginate tokens
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTokens = sortedTokens.slice(startIndex, startIndex + itemsPerPage);
  const totalPages = Math.ceil(tokens.length / itemsPerPage);

  if (isLoading) {
    return (
      <Card className="p-6" data-testid="token-table-loading">
        <div className="flex items-center justify-center h-64">
          <div className="loading-spinner"></div>
          <span className="ml-2 text-muted-foreground">Loading tokens...</span>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden" data-testid="token-data-table">
      <div className="p-6 border-b border-border">
        <h2 className="text-lg font-semibold">Monitored Tokens</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Real-time tracking of filtered tokens with safety scores below threshold
        </p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Token Info
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                onClick={() => handleSort('rugcheckScore')}
                data-testid="sort-risk-score"
              >
                Risk Score <ArrowUpDown className="inline h-3 w-3 ml-1" />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                onClick={() => handleSort('marketCap')}
                data-testid="sort-market-cap"
              >
                Market Cap <ArrowUpDown className="inline h-3 w-3 ml-1" />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                onClick={() => handleSort('liquidity')}
                data-testid="sort-liquidity"
              >
                Liquidity <ArrowUpDown className="inline h-3 w-3 ml-1" />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                onClick={() => handleSort('holders')}
                data-testid="sort-holders"
              >
                Holders <ArrowUpDown className="inline h-3 w-3 ml-1" />
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground"
                onClick={() => handleSort('createdAt')}
                data-testid="sort-created"
              >
                Created <ArrowUpDown className="inline h-3 w-3 ml-1" />
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedTokens.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="text-muted-foreground">
                    <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg font-medium">No tokens found</p>
                    <p className="text-sm">Try adjusting your filters or wait for new tokens to be detected</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedTokens.map((token) => {
                const risk = getRiskLevel(token.rugcheckScore);
                return (
                  <tr key={token.address} className="table-row transition-colors" data-testid={`token-row-${token.address}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-accent/20 rounded-lg flex items-center justify-center">
                          <span className="text-sm font-bold" data-testid={`token-symbol-${token.address}`}>
                            {token.symbol?.slice(0, 4) || '?'}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium" data-testid={`token-name-${token.address}`}>
                            {token.name || 'Unknown Token'}
                          </div>
                          <div className="text-xs font-mono text-muted-foreground" data-testid={`token-address-${token.address}`}>
                            {`${token.address.slice(0, 4)}...${token.address.slice(-4)}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <span className={`status-dot ${risk.dotClass}`}></span>
                        <span className={`text-sm font-medium ${risk.color === 'destructive' ? 'text-destructive' : risk.color === 'warning' ? 'text-accent' : 'text-chart-1'}`}>
                          {parseFloat(token.rugcheckScore).toFixed(2)}
                        </span>
                        <Badge variant={risk.color === 'destructive' ? 'destructive' : 'secondary'} className="text-xs">
                          {risk.label}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium" data-testid={`token-market-cap-${token.address}`}>
                        {token.marketCap ? `$${parseFloat(token.marketCap).toLocaleString()}` : 'N/A'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className={token.priceChange24h && parseFloat(token.priceChange24h) >= 0 ? 'text-chart-1' : 'text-destructive'}>
                          {token.priceChange24h ? `${parseFloat(token.priceChange24h) > 0 ? '+' : ''}${parseFloat(token.priceChange24h).toFixed(1)}%` : 'N/A'}
                        </span> 24h
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium" data-testid={`token-liquidity-${token.address}`}>
                        {token.liquidity ? `$${parseFloat(token.liquidity).toLocaleString()}` : 'N/A'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {token.liquidityRatio ? `${parseFloat(token.liquidityRatio).toFixed(1)}%` : 'N/A'} ratio
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium" data-testid={`token-holders-${token.address}`}>
                        {token.holders?.toLocaleString() || 'N/A'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className="text-chart-1">+{token.traders24h || 0}</span> traders
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm" data-testid={`token-time-ago-${token.address}`}>
                        {formatTimeAgo(token.createdAt)}
                      </div>
                      <div className="text-xs text-muted-foreground" data-testid={`token-date-${token.address}`}>
                        {new Date(token.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onTokenSelect(token.address)}
                          className="p-1"
                          title="View Details"
                          data-testid={`button-view-${token.address}`}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-1 hover:text-accent"
                          title="Add to Watchlist"
                          data-testid={`button-bookmark-${token.address}`}
                        >
                          <Bookmark className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteToken(token.address)}
                          className="p-1 hover:text-destructive"
                          title="Remove Token"
                          data-testid={`button-delete-${token.address}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination */}
      {tokens.length > itemsPerPage && (
        <div className="px-6 py-4 border-t border-border flex items-center justify-between" data-testid="pagination">
          <div className="text-sm text-muted-foreground">
            Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, tokens.length)} of {tokens.length} tokens
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              data-testid="button-previous-page"
            >
              Previous
            </Button>
            <div className="flex items-center space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                    className="px-3 py-1"
                    data-testid={`button-page-${page}`}
                  >
                    {page}
                  </Button>
                );
              })}
              {totalPages > 5 && (
                <>
                  <span className="px-2 text-sm text-muted-foreground">...</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentPage(totalPages)}
                    className="px-3 py-1"
                    data-testid={`button-page-${totalPages}`}
                  >
                    {totalPages}
                  </Button>
                </>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              data-testid="button-next-page"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
