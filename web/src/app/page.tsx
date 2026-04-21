"use client"

import { useState } from "react"
import { BountyCard } from "@/components/BountyCard"
import { AuditTrail } from "@/components/AuditTrail"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

interface BountyData {
  pubkey: string
  amount: number
  dataHash: string
  isVerified: boolean
}

interface AuditEntry {
  id: string
  timestamp: string
  harnessId: string
  verificationHash: string
  payoutSignature: string
}

export default function Home() {
  const [bounties, setBounties] = useState<BountyData[]>([
    {
      pubkey: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      amount: 0.5,
      dataHash: "QmXxx...7f9G",
      isVerified: false,
    },
    {
      pubkey: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
      amount: 1.0,
      dataHash: "QmYyy...8h2K",
      isVerified: true,
    },
  ])

  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([
    {
      id: "1",
      timestamp: "2026-04-22 01:30:15",
      harnessId: "HARNESS-001",
      verificationHash: "abc123def456...",
      payoutSignature: "sig789xyz012...",
    },
  ])

  const handleVerify = (pubkey: string) => {
    // Simulate verification process
    setBounties(prev => 
      prev.map(bounty => 
        bounty.pubkey === pubkey 
          ? { ...bounty, isVerified: true }
          : bounty
      )
    )

    // Add audit trail entry
    const newAuditEntry: AuditEntry = {
      id: String(Date.now()),
      timestamp: new Date().toLocaleString(),
      harnessId: `HARNESS-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      verificationHash: `${Math.random().toString(36).substring(2, 15)}...`,
      payoutSignature: `${Math.random().toString(36).substring(2, 15)}...`,
    }
    
    setAuditEntries(prev => [newAuditEntry, ...prev])
    toast.success("Bounty verified successfully!")
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">AI Data Bounty Board</h1>
          <p className="text-slate-400">Verify AI training datasets and earn SOL rewards</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="mb-6 flex justify-between items-center">
              <h2 className="text-2xl font-semibold">Active Bounties</h2>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Submit New Bounty</Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-800">
                  <DialogHeader>
                    <DialogTitle>Submit New AI Training Set</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input placeholder="Data CID/IPFS Hash" />
                    <Input placeholder="Reward Amount (SOL)" type="number" step="0.1" />
                    <Button className="w-full">Submit Bounty</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bounties.map((bounty) => (
                <BountyCard
                  key={bounty.pubkey}
                  bountyData={bounty}
                  onVerify={handleVerify}
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-1">
            <AuditTrail entries={auditEntries} />
          </div>
        </div>
      </div>
    </main>
  )
}
