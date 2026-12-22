import React from 'react'
import { Layers } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { DashboardProjectRow, ForecastStatus } from '@/types'
import { formatDate } from '@/lib/dates'

interface ProjectProgressTableProps {
  rows: DashboardProjectRow[]
  isLoading: boolean
  apiUnavailable: boolean
  onRowClick: (projectId: string) => void
  onCreateProject: () => void
}

function renderStatus(status: ForecastStatus | null) {
  if (!status) {
    return <span className="text-muted-foreground">—</span>
  }
  switch (status) {
    case 'COMPLETED':
      return <Badge variant="success">Completed</Badge>
    case 'ON_TRACK':
      return <Badge health="on-track">On Track</Badge>
    case 'AT_RISK':
      return <Badge health="needs-review">At Risk</Badge>
    case 'DELAYED':
      return <Badge health="at-risk">Delayed</Badge>
    case 'OVERDUE':
      return <Badge variant="destructive">Overdue</Badge>
    case 'INSUFFICIENT_DATA':
      return <Badge variant="neutral">Insufficient Data</Badge>
  }
}

export const ProjectProgressTable: React.FC<ProjectProgressTableProps> = ({
  rows,
  isLoading,
  apiUnavailable,
  onRowClick,
  onCreateProject
}) => {
  return (
    <Card>
      <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <CardTitle id="project-progress-table-caption" className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <span>Project Progress</span>
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Server-computed progress, remaining points, and schedule forecasts
          </p>
        </div>
        {apiUnavailable && (
          <span className="text-[11px] font-medium text-muted-foreground bg-muted border border-border px-2.5 py-1 rounded-md w-fit">
            Dashboard API unavailable — showing —
          </span>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Loading project forecasts...
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-8 text-center space-y-2 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground">Create your first project</p>
            <button
              type="button"
              onClick={onCreateProject}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              + New Project
            </button>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="project-progress-table-caption"
            className="responsive-table-wrapper border-t border-border"
          >
            <table className="text-left text-xs">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wider text-muted-foreground sticky top-0 z-10">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold border-b border-border">
                    Project
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold border-b border-border">
                    Progress %
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold border-b border-border">
                    Remaining points
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold border-b border-border">
                    Deadline
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold border-b border-border">
                    Forecast date
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold border-b border-border">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    tabIndex={0}
                    onClick={() => onRowClick(row.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onRowClick(row.id)
                      }
                    }}
                    className="hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring cursor-pointer transition-colors"
                  >
                    <th scope="row" className="px-5 py-3.5 font-semibold text-foreground whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {row.key && (
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {row.key}
                          </span>
                        )}
                        <span className="truncate max-w-[220px]">{row.name}</span>
                      </div>
                    </th>
                    <td data-label="Progress %" className="px-4 py-3.5 text-foreground/85 tabular-nums whitespace-nowrap">
                      {row.progressPercentage !== null ? `${row.progressPercentage}%` : '—'}
                    </td>
                    <td data-label="Remaining points" className="px-4 py-3.5 text-foreground/85 tabular-nums whitespace-nowrap">
                      {row.remainingPoints !== null ? row.remainingPoints : '—'}
                    </td>
                    <td data-label="Deadline" className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                      {row.deadline ? formatDate(row.deadline, 'MMM d, yyyy') : '—'}
                    </td>
                    <td data-label="Forecast date" className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                      {row.forecastDate ? formatDate(row.forecastDate, 'MMM d, yyyy') : '—'}
                    </td>
                    <td data-label="Status" className="px-5 py-3.5 whitespace-nowrap">
                      {renderStatus(row.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
