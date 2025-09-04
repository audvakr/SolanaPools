import { useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';

interface ChartsSectionProps {
  tokens: any[];
}

export default function ChartsSection({ tokens }: ChartsSectionProps) {
  const riskChartRef = useRef<HTMLCanvasElement>(null);
  const timelineChartRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Load Chart.js dynamically
    const loadChart = async () => {
      const Chart = (await import('chart.js/auto')).default;
      
      if (riskChartRef.current) {
        // Destroy existing chart
        const existingChart = Chart.getChart(riskChartRef.current);
        if (existingChart) {
          existingChart.destroy();
        }

        // Calculate risk distribution
        const highRisk = tokens.filter(t => parseFloat(t.rugcheckScore) < 0.3).length;
        const mediumRisk = tokens.filter(t => {
          const score = parseFloat(t.rugcheckScore);
          return score >= 0.3 && score < 0.7;
        }).length;
        const lowRisk = tokens.filter(t => parseFloat(t.rugcheckScore) >= 0.7).length;

        new Chart(riskChartRef.current, {
          type: 'doughnut',
          data: {
            labels: ['High Risk', 'Medium Risk', 'Low Risk'],
            datasets: [{
              data: [highRisk, mediumRisk, lowRisk],
              backgroundColor: [
                'hsl(346, 87%, 43%)',
                'hsl(48, 96%, 53%)',
                'hsl(142, 76%, 36%)'
              ],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  color: 'hsl(215, 20%, 65%)',
                  font: { size: 12 }
                }
              }
            }
          }
        });
      }

      if (timelineChartRef.current) {
        // Destroy existing chart
        const existingChart = Chart.getChart(timelineChartRef.current);
        if (existingChart) {
          existingChart.destroy();
        }

        // Calculate tokens discovered per hour for the last 24 hours
        const now = new Date();
        const hourLabels = [];
        const hourCounts = [];
        
        for (let i = 23; i >= 0; i--) {
          const hour = new Date(now.getTime() - i * 60 * 60 * 1000);
          hourLabels.push(hour.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }));
          
          const hourStart = new Date(hour.getTime());
          hourStart.setMinutes(0, 0, 0);
          const hourEnd = new Date(hourStart.getTime() + 60 * 60 * 1000);
          
          const tokensInHour = tokens.filter(token => {
            const createdAt = new Date(token.createdAt);
            return createdAt >= hourStart && createdAt < hourEnd;
          }).length;
          
          hourCounts.push(tokensInHour);
        }

        new Chart(timelineChartRef.current, {
          type: 'line',
          data: {
            labels: hourLabels,
            datasets: [{
              label: 'New Tokens',
              data: hourCounts,
              borderColor: 'hsl(217, 91%, 60%)',
              backgroundColor: 'hsl(217, 91%, 60%, 0.1)',
              tension: 0.4,
              fill: true
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: {
                beginAtZero: true,
                grid: { color: 'hsl(222, 14%, 18%)' },
                ticks: { color: 'hsl(215, 20%, 65%)' }
              },
              x: {
                grid: { color: 'hsl(222, 14%, 18%)' },
                ticks: { color: 'hsl(215, 20%, 65%)' }
              }
            },
            plugins: {
              legend: {
                labels: {
                  color: 'hsl(215, 20%, 65%)'
                }
              }
            }
          }
        });
      }
    };

    loadChart();
  }, [tokens]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" data-testid="charts-section">
      {/* Risk Distribution Chart */}
      <Card className="p-6" data-testid="risk-chart-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Risk Distribution</h3>
          <div className="text-sm text-muted-foreground">Last 24 hours</div>
        </div>
        <div className="relative h-64">
          <canvas ref={riskChartRef} className="w-full h-full" data-testid="risk-chart" />
        </div>
      </Card>

      {/* Token Discovery Timeline */}
      <Card className="p-6" data-testid="timeline-chart-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Token Discovery Timeline</h3>
          <div className="text-sm text-muted-foreground">New tokens per hour</div>
        </div>
        <div className="relative h-64">
          <canvas ref={timelineChartRef} className="w-full h-full" data-testid="timeline-chart" />
        </div>
      </Card>
    </div>
  );
}
