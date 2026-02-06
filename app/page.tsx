'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import {
  FiLoader,
  FiDownload,
  FiRefreshCw,
  FiAlertTriangle,
  FiCheckCircle,
  FiDollarSign,
  FiTrendingDown,
  FiChevronDown,
  FiChevronUp,
  FiServer,
  FiDatabase,
  FiHardDrive,
  FiActivity,
  FiShield,
  FiClock,
  FiCopy,
  FiCheck
} from 'react-icons/fi'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

// TypeScript interfaces based on actual response schemas
interface CostOptimizationBlueprint {
  executiveSummary: {
    costRiskScore: string | number
    scoreReasoning: string
    overallAssessment: string
    keyFindings: string[]
  }
  architectureAnalysis: {
    ec2Instances?: Array<{
      type: string
      quantity: number
      utilization: string
    }>
    database?: {
      type: string
      utilization: string
    }
    storage?: {
      type: string
      utilization: string
    }
  }
  detectedInefficiencies: string[]
  optimizationRecommendations: string[]
  riskAndTradeoffAnalysis: {
    ec2Optimization?: {
      risk: string
      impact: string
    }
    storageOptimization?: {
      risk: string
      impact: string
    }
  }
  priorityActionPlan: string[]
  longTermFinOpsGovernance: {
    monitoring: string
    reviewFrequency: string
    resourceOptimizationPolicy: string
  }
}

interface CostInefficiency {
  issue: string
  category: string
  reasoning: string
  currentCost: string
  severity: string
}

interface OptimizationRecommendation {
  inefficiency: string
  recommendation: string
  alternative: string
  costReductionReasoning: string
  performanceTradeoff: string
  riskLevel: string
  savingsPotential: string
  implementationComplexity: string
  timeframe: string
}

interface RiskAssessment {
  optimization: string
  availabilityImpact: {
    assessment: string
    details: string
  }
  latencyImpact: {
    assessment: string
    details: string
  }
  scalabilityImpact: {
    assessment: string
    details: string
  }
  securityImpact: {
    assessment: string
    details: string
  }
  overallRisk: string
  recommendation: string
}

interface ActionPlanItem {
  priority: string
  action: string
  expectedSavings: string
  effort: string
  timeline: string
  risk: string
}

// Manager Agent ID
const COST_GUARDIAN_MANAGER_ID = '6985915bab4bf65a66ad0860'

export default function Home() {
  // Screen state
  const [currentScreen, setCurrentScreen] = useState<'input' | 'results'>('input')

  // Input state
  const [infrastructureDescription, setInfrastructureDescription] = useState('')
  const [showExample, setShowExample] = useState(false)

  // Loading state
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisProgress, setAnalysisProgress] = useState('')

  // Results state
  const [costBlueprint, setCostBlueprint] = useState<CostOptimizationBlueprint | null>(null)
  const [inefficiencies, setInefficiencies] = useState<CostInefficiency[]>([])
  const [recommendations, setRecommendations] = useState<OptimizationRecommendation[]>([])
  const [riskAssessments, setRiskAssessments] = useState<RiskAssessment[]>([])
  const [actionPlan, setActionPlan] = useState<ActionPlanItem[]>([])
  const [rawResponse, setRawResponse] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Copy state
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({})

  const examplePrompt = `Node.js backend running on 3 always-on EC2 instances (t3.large), PostgreSQL RDS db.m5.large, S3 standard storage, auto-scaling disabled, 15,000 monthly users, low-to-medium traffic, single region deployment, budget-sensitive startup.`

  const handleAnalyzeCosts = async () => {
    if (!infrastructureDescription.trim()) {
      setError('Please enter your infrastructure description')
      return
    }

    setIsAnalyzing(true)
    setError(null)
    setAnalysisProgress('Analyzing infrastructure...')

    try {
      setAnalysisProgress('Coordinating with Cost Guardian Manager...')
      const result = await callAIAgent(infrastructureDescription, COST_GUARDIAN_MANAGER_ID)

      if (!result.success) {
        throw new Error(result.error || 'Failed to analyze costs')
      }

      setAnalysisProgress('Processing cost optimization data...')

      // Store raw response
      const rawText = result.raw_response || JSON.stringify(result.response, null, 2)
      setRawResponse(rawText)

      // Parse manager response
      const blueprintData = parseCostManagerResponse(result)

      setCostBlueprint(blueprintData)
      setCurrentScreen('results')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during analysis')
    } finally {
      setIsAnalyzing(false)
      setAnalysisProgress('')
    }
  }

  const parseCostManagerResponse = (result: any): CostOptimizationBlueprint => {
    // Check if we have structured response
    if (result.response?.result?.costOptimizationBlueprint) {
      return result.response.result.costOptimizationBlueprint
    }

    // Fallback: create default structure
    return {
      executiveSummary: {
        costRiskScore: 'N/A',
        scoreReasoning: 'Analysis in progress',
        overallAssessment: 'See raw response for details',
        keyFindings: []
      },
      architectureAnalysis: {},
      detectedInefficiencies: [],
      optimizationRecommendations: [],
      riskAndTradeoffAnalysis: {},
      priorityActionPlan: [],
      longTermFinOpsGovernance: {
        monitoring: '',
        reviewFrequency: '',
        resourceOptimizationPolicy: ''
      }
    }
  }

  const getCostRiskScoreColor = (score: string | number): string => {
    const numScore = typeof score === 'string' ? parseFloat(score) || 0 : score
    if (numScore >= 7) return 'text-red-400'
    if (numScore >= 4) return 'text-yellow-400'
    return 'text-green-400'
  }

  const getCostRiskScoreIcon = (score: string | number) => {
    const numScore = typeof score === 'string' ? parseFloat(score) || 0 : score
    if (numScore >= 7) return <FiAlertTriangle className="text-red-400 text-6xl" />
    if (numScore >= 4) return <FiAlertTriangle className="text-yellow-400 text-6xl" />
    return <FiCheckCircle className="text-green-400 text-6xl" />
  }

  const getCostRiskScoreLabel = (score: string | number): string => {
    const numScore = typeof score === 'string' ? parseFloat(score) || 0 : score
    if (numScore >= 7) return 'Severe Overprovisioning'
    if (numScore >= 4) return 'Moderate Waste'
    return 'Highly Optimized'
  }

  const getSeverityBadge = (severity: string) => {
    const severityLower = severity.toLowerCase()
    if (severityLower === 'critical') {
      return <Badge className="bg-red-500 text-white">Critical</Badge>
    }
    if (severityLower === 'high') {
      return <Badge className="bg-orange-500 text-white">High</Badge>
    }
    if (severityLower === 'medium') {
      return <Badge className="bg-yellow-500 text-black">Medium</Badge>
    }
    return <Badge className="bg-green-500 text-white">Low</Badge>
  }

  const getSavingsPotentialBadge = (potential: string) => {
    const potentialLower = potential.toLowerCase()
    if (potentialLower === 'high') {
      return <Badge className="bg-green-500 text-white flex items-center gap-1"><FiTrendingDown />High</Badge>
    }
    if (potentialLower === 'medium') {
      return <Badge className="bg-yellow-500 text-black flex items-center gap-1"><FiTrendingDown />Medium</Badge>
    }
    return <Badge className="bg-gray-500 text-white flex items-center gap-1"><FiTrendingDown />Low</Badge>
  }

  const getPriorityBadge = (priority: string) => {
    const priorityLower = priority.toLowerCase()
    if (priorityLower === 'high') {
      return <Badge className="bg-red-500 text-white">High Priority</Badge>
    }
    if (priorityLower === 'medium') {
      return <Badge className="bg-yellow-500 text-black">Medium Priority</Badge>
    }
    return <Badge className="bg-blue-500 text-white">Low Priority</Badge>
  }

  const handleCopy = async (key: string, content: string) => {
    const success = await copyToClipboard(content)
    if (success) {
      setCopiedStates({ ...copiedStates, [key]: true })
      setTimeout(() => {
        setCopiedStates({ ...copiedStates, [key]: false })
      }, 2000)
    }
  }

  const handleDownloadMarkdown = () => {
    if (!rawResponse) return

    const markdown = `# CloudCost Guardian Report\n\n${rawResponse}`
    const blob = new Blob([markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'cost-optimization-report.md'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDownloadJSON = () => {
    if (!costBlueprint) return

    const json = JSON.stringify(costBlueprint, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'cost-optimization-report.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleNewAnalysis = () => {
    setCurrentScreen('input')
    setInfrastructureDescription('')
    setCostBlueprint(null)
    setInefficiencies([])
    setRecommendations([])
    setRiskAssessments([])
    setActionPlan([])
    setRawResponse('')
    setError(null)
  }

  // Render input screen
  if (currentScreen === 'input') {
    return (
      <div className="min-h-screen bg-[#0f1419] text-gray-100">
        <div className="container mx-auto px-4 py-12 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-4">
              <FiDollarSign className="text-[#f59e0b] text-5xl" />
              <h1 className="text-5xl font-bold text-white" style={{ fontFamily: 'monospace' }}>
                CloudCost Guardian
              </h1>
            </div>
            <p className="text-xl text-gray-400" style={{ fontFamily: 'sans-serif' }}>
              Intelligent FinOps & DevOps Cost Optimization
            </p>
          </div>

          {/* Main Input Card */}
          <Card className="bg-[#1a1f2e] border-[#f59e0b]/20 shadow-2xl mb-6">
            <CardHeader>
              <CardTitle className="text-2xl text-white">Describe Your Infrastructure</CardTitle>
              <CardDescription className="text-gray-400">
                Provide details about your cloud infrastructure, instances, databases, storage, traffic, and budget
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Infrastructure Description */}
              <div className="space-y-2">
                <Textarea
                  value={infrastructureDescription}
                  onChange={(e) => setInfrastructureDescription(e.target.value)}
                  placeholder="Example: Node.js backend on 3 always-on EC2 instances (t3.large), PostgreSQL RDS db.m5.large, S3 standard storage, auto-scaling disabled, 15,000 monthly users, low-to-medium traffic..."
                  className="min-h-[180px] bg-[#0f1419] border-[#f59e0b]/30 text-gray-100 placeholder:text-gray-500 font-mono text-sm"
                  disabled={isAnalyzing}
                />
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-4 bg-red-950/30 border border-red-500/50 rounded-lg flex items-start gap-3">
                  <FiAlertTriangle className="text-red-400 mt-0.5 flex-shrink-0" />
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}

              {/* Analyze Button */}
              <Button
                onClick={handleAnalyzeCosts}
                disabled={isAnalyzing || !infrastructureDescription.trim()}
                className="w-full bg-[#f59e0b] hover:bg-[#f59e0b]/90 text-black font-semibold py-6 text-lg"
              >
                {isAnalyzing ? (
                  <>
                    <FiLoader className="mr-2 animate-spin" />
                    {analysisProgress || 'Analyzing Costs...'}
                  </>
                ) : (
                  <>
                    <FiDollarSign className="mr-2" />
                    Analyze Costs
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Example Prompt Collapsible */}
          <Collapsible open={showExample} onOpenChange={setShowExample}>
            <Card className="bg-[#1a1f2e] border-[#f59e0b]/20">
              <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-[#0f1419]/50 transition-colors">
                <div className="flex items-center gap-2">
                  <span className="text-[#10b981] font-mono text-sm">Example Infrastructure Scenario</span>
                </div>
                {showExample ? <FiChevronUp className="text-gray-400" /> : <FiChevronDown className="text-gray-400" />}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-4 pb-4">
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <p className="text-gray-300 font-mono text-sm whitespace-pre-wrap">{examplePrompt}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setInfrastructureDescription(examplePrompt)}
                      className="mt-3 border-[#10b981] text-[#10b981] hover:bg-[#10b981]/10"
                    >
                      Use This Example
                    </Button>
                  </div>
                </div>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </div>
      </div>
    )
  }

  // Render results screen
  return (
    <div className="min-h-screen bg-[#0f1419] text-gray-100 pb-24">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
              <FiDollarSign className="text-[#f59e0b]" />
              Cost Optimization Report
            </h1>
            <p className="text-gray-400">Comprehensive FinOps analysis and recommendations</p>
          </div>
          <Button
            onClick={handleNewAnalysis}
            variant="outline"
            className="border-[#f59e0b]/30 text-gray-300 hover:bg-[#1a1f2e]"
          >
            <FiRefreshCw className="mr-2" />
            New Analysis
          </Button>
        </div>

        {/* Cost Risk Score Hero Section */}
        {costBlueprint?.executiveSummary && (
          <Card className="bg-gradient-to-br from-[#1a1f2e] to-[#0f1419] border-[#f59e0b]/30 shadow-2xl mb-8">
            <CardContent className="pt-8 pb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  {getCostRiskScoreIcon(costBlueprint.executiveSummary.costRiskScore)}
                  <div>
                    <h2 className="text-sm text-gray-400 mb-1">Cost Risk Score</h2>
                    <div className={`text-6xl font-bold ${getCostRiskScoreColor(costBlueprint.executiveSummary.costRiskScore)}`}>
                      {costBlueprint.executiveSummary.costRiskScore}/10
                    </div>
                    <p className="text-lg mt-2 font-semibold">{getCostRiskScoreLabel(costBlueprint.executiveSummary.costRiskScore)}</p>
                  </div>
                </div>
                <div className="flex-1 ml-8">
                  <p className="text-gray-300 mb-4">{costBlueprint.executiveSummary.scoreReasoning}</p>
                  <p className="text-sm text-gray-400 italic">{costBlueprint.executiveSummary.overallAssessment}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Analysis Sections */}
        <Accordion type="multiple" defaultValue={['executive', 'architecture']} className="space-y-4">
          {/* Executive Summary */}
          {costBlueprint?.executiveSummary && (
            <AccordionItem value="executive" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiCheckCircle className="text-[#10b981]" />
                  Executive Summary
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6">
                <div className="space-y-4">
                  {/* Overall Assessment */}
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#f59e0b] mb-2">Overall Assessment</h4>
                    <p className="text-gray-300 text-sm">{costBlueprint.executiveSummary.overallAssessment}</p>
                  </div>

                  {/* Key Findings */}
                  {costBlueprint.executiveSummary.keyFindings && costBlueprint.executiveSummary.keyFindings.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-[#10b981]">Key Findings:</h4>
                      <ul className="space-y-2">
                        {costBlueprint.executiveSummary.keyFindings.map((finding, idx) => (
                          <li key={idx} className="flex gap-3 items-start">
                            <FiAlertTriangle className="text-[#f59e0b] mt-0.5 flex-shrink-0" />
                            <span className="text-gray-300 text-sm">{finding}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Architecture Analysis */}
          {costBlueprint?.architectureAnalysis && (
            <AccordionItem value="architecture" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiServer className="text-[#f59e0b]" />
                  Architecture Analysis
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-4">
                {/* EC2 Instances */}
                {costBlueprint.architectureAnalysis.ec2Instances && costBlueprint.architectureAnalysis.ec2Instances.length > 0 && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-3 flex items-center gap-2">
                      <FiServer />
                      EC2 Instances
                    </h4>
                    <div className="space-y-2">
                      {costBlueprint.architectureAnalysis.ec2Instances.map((instance, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <span className="text-gray-300">
                            {instance.quantity}x {instance.type}
                          </span>
                          <Badge className="bg-[#f59e0b]/20 text-[#f59e0b]">
                            {instance.utilization} utilization
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Database */}
                {costBlueprint.architectureAnalysis.database && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2 flex items-center gap-2">
                      <FiDatabase />
                      Database
                    </h4>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-300">{costBlueprint.architectureAnalysis.database.type}</span>
                      <Badge className="bg-[#f59e0b]/20 text-[#f59e0b]">
                        {costBlueprint.architectureAnalysis.database.utilization} utilization
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Storage */}
                {costBlueprint.architectureAnalysis.storage && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2 flex items-center gap-2">
                      <FiHardDrive />
                      Storage
                    </h4>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-300">{costBlueprint.architectureAnalysis.storage.type}</span>
                      <Badge className="bg-[#f59e0b]/20 text-[#f59e0b]">
                        {costBlueprint.architectureAnalysis.storage.utilization} utilization
                      </Badge>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Detected Inefficiencies */}
          {costBlueprint?.detectedInefficiencies && costBlueprint.detectedInefficiencies.length > 0 && (
            <AccordionItem value="inefficiencies" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiAlertTriangle className="text-red-400" />
                  Detected Inefficiencies
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-3">
                {costBlueprint.detectedInefficiencies.map((inefficiency, idx) => (
                  <div key={idx} className="p-4 bg-[#0f1419] rounded-lg border border-red-500/20">
                    <div className="flex items-start gap-3">
                      <FiAlertTriangle className="text-red-400 mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-gray-300 text-sm">{inefficiency}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Optimization Recommendations */}
          {costBlueprint?.optimizationRecommendations && costBlueprint.optimizationRecommendations.length > 0 && (
            <AccordionItem value="recommendations" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiTrendingDown className="text-[#10b981]" />
                  Optimization Recommendations
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-3">
                {costBlueprint.optimizationRecommendations.map((recommendation, idx) => (
                  <div key={idx} className="p-4 bg-[#0f1419] rounded-lg border border-[#10b981]/20">
                    <div className="flex items-start gap-3">
                      <FiTrendingDown className="text-[#10b981] mt-1 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-gray-300 text-sm">{recommendation}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Risk & Trade-off Analysis */}
          {costBlueprint?.riskAndTradeoffAnalysis && (
            <AccordionItem value="risks" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiShield className="text-[#f59e0b]" />
                  Risk & Trade-off Analysis
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-4">
                {/* EC2 Optimization */}
                {costBlueprint.riskAndTradeoffAnalysis.ec2Optimization && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2">EC2 Optimization</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Risk Level:</span>
                        <span className="text-gray-300">{costBlueprint.riskAndTradeoffAnalysis.ec2Optimization.risk}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Impact:</span>
                        <span className="text-gray-300">{costBlueprint.riskAndTradeoffAnalysis.ec2Optimization.impact}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Storage Optimization */}
                {costBlueprint.riskAndTradeoffAnalysis.storageOptimization && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2">Storage Optimization</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Risk Level:</span>
                        <span className="text-gray-300">{costBlueprint.riskAndTradeoffAnalysis.storageOptimization.risk}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Impact:</span>
                        <span className="text-gray-300">{costBlueprint.riskAndTradeoffAnalysis.storageOptimization.impact}</span>
                      </div>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Priority Action Plan */}
          {costBlueprint?.priorityActionPlan && costBlueprint.priorityActionPlan.length > 0 && (
            <AccordionItem value="actionplan" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiActivity className="text-[#f59e0b]" />
                  Priority Action Plan
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-3">
                {costBlueprint.priorityActionPlan.map((action, idx) => (
                  <div key={idx} className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#f59e0b] text-black flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-gray-300 text-sm">{action}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Long-Term FinOps Governance */}
          {costBlueprint?.longTermFinOpsGovernance && (
            <AccordionItem value="governance" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiClock className="text-[#10b981]" />
                  Long-Term FinOps Governance
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-4">
                {costBlueprint.longTermFinOpsGovernance.monitoring && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2">Monitoring</h4>
                    <p className="text-gray-300 text-sm">{costBlueprint.longTermFinOpsGovernance.monitoring}</p>
                  </div>
                )}

                {costBlueprint.longTermFinOpsGovernance.reviewFrequency && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2">Review Frequency</h4>
                    <p className="text-gray-300 text-sm">{costBlueprint.longTermFinOpsGovernance.reviewFrequency}</p>
                  </div>
                )}

                {costBlueprint.longTermFinOpsGovernance.resourceOptimizationPolicy && (
                  <div className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20">
                    <h4 className="text-sm font-semibold text-[#10b981] mb-2">Resource Optimization Policy</h4>
                    <p className="text-gray-300 text-sm">{costBlueprint.longTermFinOpsGovernance.resourceOptimizationPolicy}</p>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Raw Response */}
          {rawResponse && (
            <AccordionItem value="raw" className="bg-[#1a1f2e] border-[#f59e0b]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiServer className="text-gray-400" />
                  Full Report (Raw)
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6">
                <div className="relative">
                  <pre className="p-4 bg-[#0f1419] rounded-lg border border-[#f59e0b]/20 overflow-x-auto max-h-96">
                    <code className="text-gray-300 text-xs font-mono whitespace-pre-wrap">
                      {rawResponse}
                    </code>
                  </pre>
                  <Button
                    onClick={() => handleCopy('raw', rawResponse)}
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2 border-[#10b981] text-[#10b981] hover:bg-[#10b981]/10"
                  >
                    {copiedStates['raw'] ? (
                      <>
                        <FiCheck className="mr-1" />
                        Copied
                      </>
                    ) : (
                      <>
                        <FiCopy className="mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </div>

      {/* Sticky Download Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#1a1f2e] border-t border-[#f59e0b]/20 shadow-lg">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between max-w-6xl">
          <p className="text-gray-400 text-sm">Download your cost optimization report</p>
          <div className="flex gap-3">
            <Button
              onClick={handleDownloadMarkdown}
              variant="outline"
              className="border-[#10b981] text-[#10b981] hover:bg-[#10b981]/10"
            >
              <FiDownload className="mr-2" />
              Download as Markdown
            </Button>
            <Button
              onClick={handleDownloadJSON}
              variant="outline"
              className="border-[#f59e0b] text-[#f59e0b] hover:bg-[#f59e0b]/10"
            >
              <FiDownload className="mr-2" />
              Download as JSON
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
