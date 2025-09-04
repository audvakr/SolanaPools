import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { api } from '@/lib/api';
import { ExternalLink, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface TokenModalProps {
  tokenAddress: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function TokenModal({ tokenAddress, isOpen, onClose }: TokenModalProps) {
  const { toast } = useToast();

  const { data: token, isLoading } = useQuery({
    queryKey: ['/api/tokens', tokenAddress],
    queryFn: () => api.tokens.get(tokenAddress!),
    enabled: !!tokenAddress && isOpen,
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "Token address copied successfully",
    });
  };

  const getRiskLevel = (score: string) => {
    const numScore = parseFloat(score);
    if (numScore < 0.3) return { label: 'HIGH RISK', variant: 'destructive' as const };
    if (numScore < 0.7) return { label: 'MEDIUM RISK', variant: 'secondary' as const };
    return { label: 'LOW RISK', variant: 'secondary' as const };
  };

  if (!tokenAddress) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose} data-testid="token-modal">
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle data-testid="modal-title">Token Details</DialogTitle>
        </DialogHeader>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="loading-spinner mr-2"></div>
            <span className="text-muted-foreground">Loading token details...</span>
          </div>
        ) : token ? (
          <div className="space-y-6" data-testid="token-details">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-lg" data-testid="modal-token-name">{token.name}</h4>
                <p className="text-muted-foreground text-sm" data-testid="modal-token-symbol">
                  Symbol: {token.symbol}
                </p>
              </div>
              <div className="text-right">
                <Badge variant={getRiskLevel(token.rugcheckScore).variant} data-testid="modal-risk-badge">
                  {getRiskLevel(token.rugcheckScore).label}
                </Badge>
                <p className="text-sm text-muted-foreground mt-1">
                  Score: {parseFloat(token.rugcheckScore).toFixed(4)}
                </p>
              </div>
            </div>

            <Separator />

            {/* Address */}
            <div>
              <h4 className="font-semibold mb-2">Contract Address</h4>
              <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                <code className="font-mono text-sm flex-1" data-testid="modal-token-address">
                  {token.address}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(token.address)}
                  data-testid="button-copy-address"
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  data-testid="button-view-explorer"
                >
                  <a 
                    href={`https://solscan.io/token/${token.address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>

            <Separator />

            {/* Market Data */}
            <div>
              <h4 className="font-semibold mb-4">Market Data</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Market Cap</p>
                    <p className="font-semibold" data-testid="modal-market-cap">
                      {token.marketCap ? `$${parseFloat(token.marketCap).toLocaleString()}` : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Liquidity</p>
                    <p className="font-semibold" data-testid="modal-liquidity">
                      {token.liquidity ? `$${parseFloat(token.liquidity).toLocaleString()}` : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">24h Price Change</p>
                    <p className={`font-semibold ${
                      token.priceChange24h && parseFloat(token.priceChange24h) >= 0 
                        ? 'text-chart-1' 
                        : 'text-destructive'
                    }`} data-testid="modal-price-change">
                      {token.priceChange24h 
                        ? `${parseFloat(token.priceChange24h) > 0 ? '+' : ''}${parseFloat(token.priceChange24h).toFixed(2)}%`
                        : 'N/A'
                      }
                    </p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Holders</p>
                    <p className="font-semibold" data-testid="modal-holders">
                      {token.holders?.toLocaleString() || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">24h Traders</p>
                    <p className="font-semibold" data-testid="modal-traders">
                      {token.traders24h?.toLocaleString() || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Liquidity Ratio</p>
                    <p className="font-semibold" data-testid="modal-liquidity-ratio">
                      {token.liquidityRatio ? `${parseFloat(token.liquidityRatio).toFixed(1)}%` : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Timestamps */}
            <div>
              <h4 className="font-semibold mb-2">Timestamps</h4>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-muted-foreground">First Detected</p>
                  <p className="text-sm font-mono" data-testid="modal-created-at">
                    {new Date(token.createdAt).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Updated</p>
                  <p className="text-sm font-mono" data-testid="modal-updated-at">
                    {new Date(token.updatedAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8" data-testid="modal-error">
            <p className="text-muted-foreground">Token not found or failed to load details</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
