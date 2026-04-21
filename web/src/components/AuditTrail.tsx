import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

interface AuditEntry {
  id: string
  timestamp: string
  harnessId: string
  verificationHash: string
  payoutSignature: string
}

interface AuditTrailProps {
  entries: AuditEntry[]
}

export function AuditTrail({ entries }: AuditTrailProps) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Harness Audit Trail</h3>
        <Badge variant="outline">{entries.length} verifications</Badge>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="border-slate-800">
            <TableHead className="text-slate-400">Timestamp</TableHead>
            <TableHead className="text-slate-400">Harness ID</TableHead>
            <TableHead className="text-slate-400">Verification Hash</TableHead>
            <TableHead className="text-slate-400">Payout Signature</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id} className="border-slate-800">
              <TableCell className="text-slate-300 font-mono text-sm">
                {entry.timestamp}
              </TableCell>
              <TableCell className="text-slate-300 font-mono text-sm">
                {entry.harnessId}
              </TableCell>
              <TableCell className="text-slate-300 font-mono text-sm">
                {entry.verificationHash.slice(0, 8)}...
              </TableCell>
              <TableCell className="text-slate-300 font-mono text-sm">
                {entry.payoutSignature.slice(0, 8)}...
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
