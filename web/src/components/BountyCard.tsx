import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface BountyData {
  pubkey: string
  creator: string
  amount: number
  dataHash?: string
  submitter?: string
  isVerified: boolean
  harness: string
  timestamp: string
}

interface BountyCardProps {
  bountyData: BountyData
  onVerify: (pubkey: string) => void
}

export function BountyCard({ bountyData, onVerify }: BountyCardProps) {
  const hasData = !!bountyData.dataHash
  const canVerify = hasData && !bountyData.isVerified

  return (
    <Card className="w-full max-w-md bg-slate-900 border-slate-800">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg font-bold text-white mb-1">
              {bountyData.creator}
            </CardTitle>
            <p className="text-xs text-slate-500 font-mono">
              {bountyData.pubkey.slice(0, 8)}...{bountyData.pubkey.slice(-8)}
            </p>
          </div>
          <Badge variant={bountyData.isVerified ? "default" : hasData ? "secondary" : "outline"}>
            {bountyData.isVerified ? "Verified" : hasData ? "Pending" : "Open"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-400">Reward:</span>
          <span className="text-sm font-semibold text-green-400">{bountyData.amount} SOL</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-sm text-slate-400">Harness:</span>
          <span className="text-xs font-mono text-blue-400">{bountyData.harness}</span>
        </div>

        {bountyData.submitter && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-slate-400">Submitter:</span>
            <span className="text-xs text-slate-300">{bountyData.submitter}</span>
          </div>
        )}

        {bountyData.dataHash && (
          <div className="pt-2 border-t border-slate-800">
            <p className="text-xs text-slate-400 mb-1">Data CID:</p>
            <p className="text-xs font-mono text-blue-400 break-all">
              {bountyData.dataHash}
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-slate-800">
          <p className="text-xs text-slate-500">{bountyData.timestamp}</p>
        </div>
      </CardContent>
      <CardFooter>
        {canVerify ? (
          <Button 
            className="w-full bg-blue-600 hover:bg-blue-500"
            onClick={() => onVerify(bountyData.pubkey)}
          >
            Verify with Harness
          </Button>
        ) : bountyData.isVerified ? (
          <Button 
            className="w-full bg-green-600 hover:bg-green-500"
            disabled
          >
            ✓ Completed
          </Button>
        ) : hasData ? (
          <Button 
            className="w-full bg-yellow-600 hover:bg-yellow-500"
            disabled
          >
            Pending Verification
          </Button>
        ) : (
          <Button 
            className="w-full bg-slate-600 hover:bg-slate-500"
            disabled
          >
            Awaiting Submission
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
