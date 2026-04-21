"use client"

import { useState } from "react"
import { BountyCard } from "@/components/BountyCard"
import { AuditTrail } from "@/components/AuditTrail"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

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
      creator: "CreatorDAO",
      amount: 0.5,
      dataHash: "QmXxx...7f9G",
      submitter: "DataContributor1",
      isVerified: false,
      harness: "HARNESS-001",
      timestamp: "2026-04-22 01:30:15",
    },
    {
      pubkey: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
      creator: "AIResearchLab",
      amount: 1.0,
      dataHash: "QmYyy...8h2K",
      submitter: "DataContributor2",
      isVerified: true,
      harness: "HARNESS-001",
      timestamp: "2026-04-22 01:15:20",
    },
    {
      pubkey: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      creator: "TrainingDataCo",
      amount: 2.0,
      isVerified: false,
      harness: "HARNESS-002",
      timestamp: "2026-04-22 01:45:30",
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
    {
      id: "2",
      timestamp: "2026-04-22 01:15:20",
      harnessId: "HARNESS-001",
      verificationHash: "def456ghi789...",
      payoutSignature: "sig012abc345...",
    },
  ])

  const [newBounty, setNewBounty] = useState({
    amount: "",
    harness: "",
  })

  const [newSubmission, setNewSubmission] = useState({
    cid: "",
    bountyPubkey: "",
  })

  const handleCreateBounty = () => {
    if (!newBounty.amount || !newBounty.harness) {
      toast.error("Please fill all fields")
      return
    }

    const bounty: BountyData = {
      pubkey: `Bounty-${Date.now()}`,
      creator: "CurrentUser",
      amount: parseFloat(newBounty.amount),
      isVerified: false,
      harness: newBounty.harness,
      timestamp: new Date().toLocaleString(),
    }

    setBounties(prev => [bounty, ...prev])
    setNewBounty({ amount: "", harness: "" })
    toast.success("Bounty created successfully!")
  }

  const handleSubmitData = () => {
    if (!newSubmission.cid || !newSubmission.bountyPubkey) {
      toast.error("Please fill all fields")
      return
    }

    setBounties(prev =>
      prev.map(bounty =>
        bounty.pubkey === newSubmission.bountyPubkey
          ? { ...bounty, dataHash: newSubmission.cid, submitter: "CurrentUser" }
          : bounty
      )
    )

    setNewSubmission({ cid: "", bountyPubkey: "" })
    toast.success("Data submitted successfully!")
  }

  const handleVerify = (pubkey: string) => {
    setBounties(prev =>
      prev.map(bounty =>
        bounty.pubkey === pubkey
          ? { ...bounty, isVerified: true }
          : bounty
      )
    )

    const bounty = bounties.find(b => b.pubkey === pubkey)
    if (bounty) {
      const newAuditEntry: AuditEntry = {
        id: String(Date.now()),
        timestamp: new Date().toLocaleString(),
        harnessId: bounty.harness,
        verificationHash: `${Math.random().toString(36).substring(2, 15)}...`,
        payoutSignature: `${Math.random().toString(36).substring(2, 15)}...`,
      }
      
      setAuditEntries(prev => [newAuditEntry, ...prev])
      toast.success("Bounty verified and payment released!")
    }
  }

  const openBounties = bounties.filter(b => !b.isVerified && b.dataHash)
  const availableBounties = bounties.filter(b => !b.isVerified && !b.dataHash)
  const completedBounties = bounties.filter(b => b.isVerified)

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">AI Data Bounty Protocol</h1>
          <p className="text-slate-400">
            Decentralized AI-verified data submissions on Solana
          </p>
          <div className="flex gap-4 mt-4">
            <Badge variant="outline">{availableBounties.length} Available</Badge>
            <Badge variant="outline">{openBounties.length} Pending</Badge>
            <Badge variant="default">{completedBounties.length} Completed</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Action Buttons */}
            <div className="flex gap-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="default">Create Bounty</Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-800">
                  <DialogHeader>
                    <DialogTitle>Create New AI Data Bounty</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Reward Amount (SOL)"
                      type="number"
                      step="0.1"
                      value={newBounty.amount}
                      onChange={(e) => setNewBounty(prev => ({ ...prev, amount: e.target.value }))}
                    />
                    <Input
                      placeholder="Authorized Harness ID"
                      value={newBounty.harness}
                      onChange={(e) => setNewBounty(prev => ({ ...prev, harness: e.target.value }))}
                    />
                    <Button className="w-full" onClick={handleCreateBounty}>
                      Create Bounty
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Submit Data</Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-800">
                  <DialogHeader>
                    <DialogTitle>Submit AI Training Data</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="IPFS CID"
                      value={newSubmission.cid}
                      onChange={(e) => setNewSubmission(prev => ({ ...prev, cid: e.target.value }))}
                    />
                    <Input
                      placeholder="Bounty Public Key"
                      value={newSubmission.bountyPubkey}
                      onChange={(e) => setNewSubmission(prev => ({ ...prev, bountyPubkey: e.target.value }))}
                    />
                    <Button className="w-full" onClick={handleSubmitData}>
                      Submit Data
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* Available Bounties */}
            {availableBounties.length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold mb-4">Available Bounties</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {availableBounties.map((bounty) => (
                    <BountyCard
                      key={bounty.pubkey}
                      bountyData={bounty}
                      onVerify={handleVerify}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Pending Verification */}
            {openBounties.length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold mb-4">Pending Verification</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {openBounties.map((bounty) => (
                    <BountyCard
                      key={bounty.pubkey}
                      bountyData={bounty}
                      onVerify={handleVerify}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Completed Bounties */}
            {completedBounties.length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold mb-4">Completed Bounties</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {completedBounties.map((bounty) => (
                    <BountyCard
                      key={bounty.pubkey}
                      bountyData={bounty}
                      onVerify={handleVerify}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <AuditTrail entries={auditEntries} />
            
            {/* Protocol Info */}
            <div className="mt-6 p-4 bg-slate-900 rounded-lg border border-slate-800">
              <h3 className="text-lg font-semibold mb-2">How It Works</h3>
              <ol className="text-sm text-slate-400 space-y-2">
                <li>1. Creator posts bounty with SOL reward</li>
                <li>2. Taker submits data via IPFS</li>
                <li>3. AI harness verifies data quality</li>
                <li>4. Smart contract releases payment</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
