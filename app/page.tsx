'use client'

import { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  FiLoader,
  FiCheck,
  FiCopy,
  FiChevronDown,
  FiChevronUp,
  FiServer,
  FiBox,
  FiGitBranch,
  FiTrendingUp,
  FiDollarSign,
  FiDownload,
  FiRefreshCw,
  FiAlertCircle,
  FiCheckCircle
} from 'react-icons/fi'

// TypeScript interfaces based on actual test responses
interface BlueprintData {
  projectSummary?: {
    techStack?: any
    trafficEstimates?: any
    budgetConstraints?: any
    securityNeeds?: any
    assumptions?: string[]
  }
  infrastructure?: {
    cloudStrategy?: any
    computeType?: any
    databaseApproach?: any
    loadBalancer?: any
    storageType?: any
    monitoringStack?: any
  }
  dockerfile?: {
    content?: string
    baseImage?: string
    buildStrategy?: string
    securityFeatures?: string[]
    optimizations?: string[]
  }
  dockerignore?: {
    content?: string
    explanation?: string
  }
  cicd?: {
    githubActionsYaml?: {
      content?: string
      filename?: string
      triggers?: string[]
      jobs?: string[]
    }
    secrets?: {
      required?: string[]
      instructions?: string
    }
    setupInstructions?: string[]
  }
  scaling?: {
    scalingStrategy?: any
    autoScaling?: any
    healthChecks?: any
    highAvailability?: any
    recoveryStrategy?: any
  }
  cost?: {
    costCategory?: string
    costBreakdown?: any
    optimizationSuggestions?: any[]
    quickWins?: string[]
    longTermStrategies?: string[]
    costMonitoring?: any
  }
  rawManagerResponse?: string
  clarifyingQuestions?: string[]
}

// Manager Agent ID
const MANAGER_AGENT_ID = '6985867bab4bf65a66ad0784'

export default function Home() {
  // Screen state
  const [currentScreen, setCurrentScreen] = useState<'input' | 'questions' | 'results'>('input')

  // Input state
  const [projectDescription, setProjectDescription] = useState('')
  const [budgetLevel, setBudgetLevel] = useState('medium')
  const [cloudPreference, setCloudPreference] = useState('any')
  const [complexity, setComplexity] = useState('standard')
  const [showExample, setShowExample] = useState(false)

  // Loading state
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState('')

  // Questions modal state
  const [clarifyingQuestions, setClarifyingQuestions] = useState<string[]>([])
  const [questionAnswers, setQuestionAnswers] = useState<Record<number, string>>({})

  // Results state
  const [blueprint, setBlueprint] = useState<BlueprintData | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Copy state
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({})

  const examplePrompt = `I'm building a Node.js REST API with PostgreSQL database. Expected traffic is around 20,000 monthly active users with peaks during business hours. Budget is limited (startup phase). Need basic security and monitoring. Tech stack: Express.js, PostgreSQL, Redis for caching.`

  const handleGenerateBlueprint = async () => {
    if (!projectDescription.trim()) {
      setError('Please enter a project description')
      return
    }

    setIsGenerating(true)
    setError(null)
    setGenerationProgress('Analyzing your requirements...')

    // Build enriched prompt
    const enrichedPrompt = `
Project Description: ${projectDescription}

Additional Context:
- Budget Level: ${budgetLevel}
- Cloud Preference: ${cloudPreference}
- Complexity: ${complexity}

Please provide a comprehensive DevOps blueprint including infrastructure decisions, containerization, CI/CD pipeline, scaling strategy, and cost optimization.
`.trim()

    try {
      setGenerationProgress('Coordinating with DevOps Architect Manager...')
      const result = await callAIAgent(enrichedPrompt, MANAGER_AGENT_ID)

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate blueprint')
      }

      // Parse manager response
      const managerText = result.raw_response || result.response.result?.text || ''

      // Check for clarifying questions in the response
      const questions = extractClarifyingQuestions(managerText)

      if (questions.length > 0) {
        setClarifyingQuestions(questions)
        setCurrentScreen('questions')
        setIsGenerating(false)
        return
      }

      // Parse the blueprint from manager response
      setGenerationProgress('Processing blueprint data...')
      const blueprintData = parseManagerResponse(managerText, result)

      setBlueprint(blueprintData)
      setCurrentScreen('results')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsGenerating(false)
      setGenerationProgress('')
    }
  }

  const handleContinueWithAnswers = async () => {
    setCurrentScreen('input')
    setIsGenerating(true)
    setGenerationProgress('Processing your answers...')

    const answersText = Object.entries(questionAnswers)
      .map(([idx, answer]) => `Q${parseInt(idx) + 1}: ${clarifyingQuestions[parseInt(idx)]}\nA: ${answer}`)
      .join('\n\n')

    const enrichedPrompt = `
Original Request: ${projectDescription}

Additional Information:
${answersText}

Budget Level: ${budgetLevel}
Cloud Preference: ${cloudPreference}
Complexity: ${complexity}

Please provide a comprehensive DevOps blueprint.
`.trim()

    try {
      setGenerationProgress('Generating complete blueprint...')
      const result = await callAIAgent(enrichedPrompt, MANAGER_AGENT_ID)

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate blueprint')
      }

      const managerText = result.raw_response || result.response.result?.text || ''
      const blueprintData = parseManagerResponse(managerText, result)

      setBlueprint(blueprintData)
      setCurrentScreen('results')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setCurrentScreen('input')
    } finally {
      setIsGenerating(false)
      setGenerationProgress('')
    }
  }

  const handleSkipQuestions = async () => {
    setCurrentScreen('input')
    setIsGenerating(true)
    setGenerationProgress('Generating with default assumptions...')

    const enrichedPrompt = `
${projectDescription}

Budget Level: ${budgetLevel}
Cloud Preference: ${cloudPreference}
Complexity: ${complexity}

Please generate a complete DevOps blueprint with reasonable assumptions.
`.trim()

    try {
      const result = await callAIAgent(enrichedPrompt, MANAGER_AGENT_ID)

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate blueprint')
      }

      const managerText = result.raw_response || result.response.result?.text || ''
      const blueprintData = parseManagerResponse(managerText, result)

      setBlueprint(blueprintData)
      setCurrentScreen('results')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setCurrentScreen('input')
    } finally {
      setIsGenerating(false)
      setGenerationProgress('')
    }
  }

  const extractClarifyingQuestions = (text: string): string[] => {
    // Extract questions from manager response
    const questionPatterns = [
      /clarifying questions?:?\s*\n([\s\S]*?)(?=\n\n|$)/i,
      /questions?:?\s*\n([\s\S]*?)(?=\n\n|$)/i,
    ]

    for (const pattern of questionPatterns) {
      const match = text.match(pattern)
      if (match) {
        const questionBlock = match[1]
        const questions = questionBlock
          .split('\n')
          .map(q => q.trim())
          .filter(q => q.match(/^[-*•]?\s*.+\?/))
          .map(q => q.replace(/^[-*•]\s*/, ''))

        if (questions.length > 0) {
          return questions.slice(0, 3) // Max 3 questions
        }
      }
    }

    return []
  }

  const parseManagerResponse = (text: string, apiResult: any): BlueprintData => {
    // Extract structured data from markdown sections
    const blueprint: BlueprintData = {
      rawManagerResponse: text,
    }

    // Try to extract sections from the manager response
    const sections = {
      projectSummary: extractSection(text, 'Project Summary'),
      infrastructure: extractSection(text, 'Infrastructure'),
      containerization: extractSection(text, 'Containerization'),
      cicd: extractSection(text, 'CI/CD'),
      scaling: extractSection(text, 'Scaling'),
      cost: extractSection(text, 'Cost'),
    }

    // Parse each section
    if (sections.projectSummary) {
      blueprint.projectSummary = {
        techStack: extractKeyValue(sections.projectSummary, 'Tech Stack'),
        trafficEstimates: extractKeyValue(sections.projectSummary, 'Traffic'),
        budgetConstraints: extractKeyValue(sections.projectSummary, 'Budget'),
        securityNeeds: extractKeyValue(sections.projectSummary, 'Security'),
        assumptions: extractListItems(sections.projectSummary),
      }
    }

    if (sections.infrastructure) {
      blueprint.infrastructure = {
        cloudStrategy: extractKeyValue(sections.infrastructure, 'Cloud'),
        computeType: extractKeyValue(sections.infrastructure, 'Compute'),
        databaseApproach: extractKeyValue(sections.infrastructure, 'Database'),
        loadBalancer: extractKeyValue(sections.infrastructure, 'Load Balancer'),
        monitoringStack: extractKeyValue(sections.infrastructure, 'Monitoring'),
      }
    }

    if (sections.containerization) {
      blueprint.dockerfile = {
        content: extractCodeBlock(text, 'dockerfile') || 'See manager response for Dockerfile details',
        buildStrategy: extractKeyValue(sections.containerization, 'Strategy') || 'Multi-stage build',
      }
    }

    if (sections.cicd) {
      blueprint.cicd = {
        githubActionsYaml: {
          content: extractCodeBlock(text, 'yaml') || extractCodeBlock(text, 'yml') || 'See manager response for CI/CD configuration',
          triggers: ['push', 'pull_request'],
        },
      }
    }

    if (sections.scaling) {
      blueprint.scaling = {
        scalingStrategy: extractKeyValue(sections.scaling, 'Strategy'),
        autoScaling: extractKeyValue(sections.scaling, 'Auto'),
        highAvailability: extractKeyValue(sections.scaling, 'Availability'),
      }
    }

    if (sections.cost) {
      blueprint.cost = {
        costCategory: extractKeyValue(sections.cost, 'Category') || 'Medium',
        optimizationSuggestions: extractListItems(sections.cost),
        quickWins: extractListItems(sections.cost),
      }
    }

    return blueprint
  }

  const extractSection = (text: string, sectionName: string): string | null => {
    const patterns = [
      new RegExp(`###?\\s*${sectionName}[:\\s]*\\n([\\s\\S]*?)(?=\\n###|$)`, 'i'),
      new RegExp(`\\*\\*${sectionName}[:\\s]*\\*\\*\\n([\\s\\S]*?)(?=\\n\\*\\*|$)`, 'i'),
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match) return match[1].trim()
    }

    return null
  }

  const extractKeyValue = (text: string, key: string): string => {
    const patterns = [
      new RegExp(`[-*•]?\\s*\\*\\*${key}[:\\s]*\\*\\*\\s*(.+?)(?=\\n|$)`, 'i'),
      new RegExp(`${key}[:\\s]+(.+?)(?=\\n|$)`, 'i'),
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match) return match[1].trim()
    }

    return ''
  }

  const extractListItems = (text: string): string[] => {
    const items = text
      .split('\n')
      .filter(line => line.match(/^[\s]*[-*•]/))
      .map(line => line.replace(/^[\s]*[-*•]\s*/, '').trim())
      .filter(line => line.length > 0)

    return items
  }

  const extractCodeBlock = (text: string, language: string): string | null => {
    const pattern = new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``, 'i')
    const match = text.match(pattern)
    return match ? match[1].trim() : null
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
    if (!blueprint) return

    let markdown = '# DevOps Blueprint\n\n'

    if (blueprint.rawManagerResponse) {
      markdown += blueprint.rawManagerResponse
    } else {
      markdown += '## Generated Blueprint\n\n'
      markdown += 'See sections below for details.\n\n'

      if (blueprint.projectSummary) {
        markdown += '## Project Summary\n\n'
        markdown += JSON.stringify(blueprint.projectSummary, null, 2) + '\n\n'
      }

      if (blueprint.infrastructure) {
        markdown += '## Infrastructure\n\n'
        markdown += JSON.stringify(blueprint.infrastructure, null, 2) + '\n\n'
      }

      if (blueprint.dockerfile?.content) {
        markdown += '## Dockerfile\n\n```dockerfile\n'
        markdown += blueprint.dockerfile.content + '\n```\n\n'
      }

      if (blueprint.cicd?.githubActionsYaml?.content) {
        markdown += '## CI/CD Pipeline\n\n```yaml\n'
        markdown += blueprint.cicd.githubActionsYaml.content + '\n```\n\n'
      }
    }

    const blob = new Blob([markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'devops-blueprint.md'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDownloadJSON = () => {
    if (!blueprint) return

    const json = JSON.stringify(blueprint, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'devops-blueprint.json'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleNewAnalysis = () => {
    setCurrentScreen('input')
    setProjectDescription('')
    setBudgetLevel('medium')
    setCloudPreference('any')
    setComplexity('standard')
    setBlueprint(null)
    setError(null)
    setClarifyingQuestions([])
    setQuestionAnswers({})
  }

  // Render input screen
  if (currentScreen === 'input') {
    return (
      <div className="min-h-screen bg-[#1a1a2e] text-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-4">
              <FiServer className="text-[#4361ee] text-4xl" />
              <h1 className="text-5xl font-bold text-white" style={{ fontFamily: 'monospace' }}>
                AutoInfra AI
              </h1>
            </div>
            <p className="text-xl text-gray-400" style={{ fontFamily: 'sans-serif' }}>
              Intelligent DevOps Architect
            </p>
          </div>

          {/* Main Input Card */}
          <Card className="bg-[#16213e] border-[#4361ee]/20 shadow-2xl mb-6">
            <CardHeader>
              <CardTitle className="text-2xl text-white">Describe Your Project</CardTitle>
              <CardDescription className="text-gray-400">
                Tell us about your application, tech stack, expected traffic, and requirements
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Project Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-gray-300">
                  Project Description
                </Label>
                <Textarea
                  id="description"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Describe your project: tech stack, expected users, traffic patterns, budget, requirements..."
                  className="min-h-[150px] bg-[#1a1a2e] border-[#4361ee]/30 text-gray-100 placeholder:text-gray-500 font-mono"
                  disabled={isGenerating}
                />
              </div>

              {/* Quick Options Grid */}
              <div className="grid md:grid-cols-3 gap-6">
                {/* Budget Level */}
                <div className="space-y-3">
                  <Label className="text-gray-300">Budget Level</Label>
                  <RadioGroup value={budgetLevel} onValueChange={setBudgetLevel} disabled={isGenerating}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="low" id="budget-low" />
                      <Label htmlFor="budget-low" className="text-gray-400 cursor-pointer">Low</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="medium" id="budget-medium" />
                      <Label htmlFor="budget-medium" className="text-gray-400 cursor-pointer">Medium</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="high" id="budget-high" />
                      <Label htmlFor="budget-high" className="text-gray-400 cursor-pointer">High</Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Cloud Preference */}
                <div className="space-y-3">
                  <Label htmlFor="cloud" className="text-gray-300">Cloud Preference</Label>
                  <Select value={cloudPreference} onValueChange={setCloudPreference} disabled={isGenerating}>
                    <SelectTrigger id="cloud" className="bg-[#1a1a2e] border-[#4361ee]/30 text-gray-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#16213e] border-[#4361ee]/30">
                      <SelectItem value="any">Any</SelectItem>
                      <SelectItem value="aws">AWS</SelectItem>
                      <SelectItem value="azure">Azure</SelectItem>
                      <SelectItem value="gcp">GCP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Complexity */}
                <div className="space-y-3">
                  <Label className="text-gray-300">Complexity</Label>
                  <RadioGroup value={complexity} onValueChange={setComplexity} disabled={isGenerating}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="minimal" id="complexity-minimal" />
                      <Label htmlFor="complexity-minimal" className="text-gray-400 cursor-pointer">Minimal</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="standard" id="complexity-standard" />
                      <Label htmlFor="complexity-standard" className="text-gray-400 cursor-pointer">Standard</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="enterprise" id="complexity-enterprise" />
                      <Label htmlFor="complexity-enterprise" className="text-gray-400 cursor-pointer">Enterprise</Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-4 bg-red-950/30 border border-red-500/50 rounded-lg flex items-start gap-3">
                  <FiAlertCircle className="text-red-400 mt-0.5 flex-shrink-0" />
                  <p className="text-red-300 text-sm">{error}</p>
                </div>
              )}

              {/* Generate Button */}
              <Button
                onClick={handleGenerateBlueprint}
                disabled={isGenerating || !projectDescription.trim()}
                className="w-full bg-[#4361ee] hover:bg-[#4361ee]/90 text-white font-semibold py-6 text-lg"
              >
                {isGenerating ? (
                  <>
                    <FiLoader className="mr-2 animate-spin" />
                    {generationProgress || 'Generating Blueprint...'}
                  </>
                ) : (
                  <>
                    <FiServer className="mr-2" />
                    Generate Blueprint
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Example Prompt Collapsible */}
          <Collapsible open={showExample} onOpenChange={setShowExample}>
            <Card className="bg-[#16213e] border-[#4361ee]/20">
              <CollapsibleTrigger className="w-full p-4 flex items-center justify-between hover:bg-[#1a1a2e]/50 transition-colors">
                <div className="flex items-center gap-2">
                  <span className="text-[#06d6a0] font-mono text-sm">Example Prompt</span>
                </div>
                {showExample ? <FiChevronUp className="text-gray-400" /> : <FiChevronDown className="text-gray-400" />}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-4 pb-4">
                  <div className="p-4 bg-[#1a1a2e] rounded-lg border border-[#4361ee]/20">
                    <p className="text-gray-300 font-mono text-sm whitespace-pre-wrap">{examplePrompt}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProjectDescription(examplePrompt)}
                      className="mt-3 border-[#06d6a0] text-[#06d6a0] hover:bg-[#06d6a0]/10"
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

  // Render questions modal
  if (currentScreen === 'questions') {
    return (
      <div className="min-h-screen bg-[#1a1a2e] text-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <Card className="bg-[#16213e] border-[#4361ee]/20 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-2xl text-white">Clarifying Questions</CardTitle>
              <CardDescription className="text-gray-400">
                Please answer these questions to help us create a better blueprint
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {clarifyingQuestions.map((question, idx) => (
                <div key={idx} className="space-y-2">
                  <Label htmlFor={`question-${idx}`} className="text-gray-300">
                    {idx + 1}. {question}
                  </Label>
                  <Input
                    id={`question-${idx}`}
                    value={questionAnswers[idx] || ''}
                    onChange={(e) => setQuestionAnswers({ ...questionAnswers, [idx]: e.target.value })}
                    className="bg-[#1a1a2e] border-[#4361ee]/30 text-gray-100"
                    placeholder="Your answer..."
                  />
                </div>
              ))}

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleContinueWithAnswers}
                  disabled={isGenerating}
                  className="flex-1 bg-[#4361ee] hover:bg-[#4361ee]/90 text-white"
                >
                  {isGenerating ? (
                    <>
                      <FiLoader className="mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Continue'
                  )}
                </Button>
                <Button
                  onClick={handleSkipQuestions}
                  disabled={isGenerating}
                  variant="outline"
                  className="flex-1 border-[#4361ee]/30 text-gray-300 hover:bg-[#1a1a2e]"
                >
                  Generate with Assumptions
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Render results screen
  return (
    <div className="min-h-screen bg-[#1a1a2e] text-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'monospace' }}>
              DevOps Blueprint
            </h1>
            <p className="text-gray-400">Your comprehensive infrastructure architecture</p>
          </div>
          <Button
            onClick={handleNewAnalysis}
            variant="outline"
            className="border-[#4361ee]/30 text-gray-300 hover:bg-[#16213e]"
          >
            <FiRefreshCw className="mr-2" />
            New Analysis
          </Button>
        </div>

        {/* Blueprint Sections */}
        <Accordion type="multiple" defaultValue={['summary']} className="space-y-4">
          {/* Project Summary */}
          <AccordionItem value="summary" className="bg-[#16213e] border-[#4361ee]/20 rounded-lg px-6">
            <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
              <div className="flex items-center gap-3">
                <FiCheckCircle className="text-[#06d6a0]" />
                Project Summary & Assumptions
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-6">
              {blueprint?.rawManagerResponse && (
                <div className="space-y-4">
                  <div className="p-4 bg-[#1a1a2e] rounded-lg border border-[#4361ee]/20">
                    <pre className="text-gray-300 text-sm whitespace-pre-wrap font-sans leading-relaxed">
                      {blueprint.rawManagerResponse.split('\n').slice(0, 20).join('\n')}
                    </pre>
                  </div>
                  {blueprint.projectSummary?.assumptions && blueprint.projectSummary.assumptions.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-gray-300">Key Assumptions:</h4>
                      <ul className="space-y-1">
                        {blueprint.projectSummary.assumptions.map((assumption, idx) => (
                          <li key={idx} className="text-gray-400 text-sm flex gap-2">
                            <span className="text-[#06d6a0]">•</span>
                            <span>{assumption}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>

          {/* Infrastructure Architecture */}
          {blueprint?.infrastructure && (
            <AccordionItem value="infrastructure" className="bg-[#16213e] border-[#4361ee]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiServer className="text-[#4361ee]" />
                  Infrastructure Architecture
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-4">
                {Object.entries(blueprint.infrastructure).map(([key, value]) => (
                  value && (
                    <div key={key} className="p-4 bg-[#1a1a2e] rounded-lg border border-[#4361ee]/20">
                      <h4 className="text-sm font-semibold text-[#06d6a0] mb-2 capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </h4>
                      <p className="text-gray-300 text-sm">
                        {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
                      </p>
                    </div>
                  )
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Dockerfile */}
          {blueprint?.dockerfile?.content && (
            <AccordionItem value="dockerfile" className="bg-[#16213e] border-[#4361ee]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiBox className="text-[#4361ee]" />
                  Dockerfile
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6">
                <div className="relative">
                  <pre className="p-4 bg-[#0d1117] rounded-lg border border-[#4361ee]/20 overflow-x-auto">
                    <code className="text-gray-300 text-sm font-mono">
                      {blueprint.dockerfile.content}
                    </code>
                  </pre>
                  <Button
                    onClick={() => handleCopy('dockerfile', blueprint.dockerfile?.content || '')}
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2 border-[#06d6a0] text-[#06d6a0] hover:bg-[#06d6a0]/10"
                  >
                    {copiedStates['dockerfile'] ? (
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
                {blueprint.dockerfile.buildStrategy && (
                  <div className="mt-4 p-3 bg-[#1a1a2e] rounded border border-[#4361ee]/20">
                    <p className="text-xs text-gray-400">
                      <span className="text-[#06d6a0] font-semibold">Build Strategy:</span> {blueprint.dockerfile.buildStrategy}
                    </p>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* CI/CD Pipeline */}
          {blueprint?.cicd?.githubActionsYaml?.content && (
            <AccordionItem value="cicd" className="bg-[#16213e] border-[#4361ee]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiGitBranch className="text-[#4361ee]" />
                  GitHub Actions Pipeline
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6">
                <div className="relative">
                  <pre className="p-4 bg-[#0d1117] rounded-lg border border-[#4361ee]/20 overflow-x-auto">
                    <code className="text-gray-300 text-sm font-mono">
                      {blueprint.cicd.githubActionsYaml.content}
                    </code>
                  </pre>
                  <Button
                    onClick={() => handleCopy('cicd', blueprint.cicd?.githubActionsYaml?.content || '')}
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2 border-[#06d6a0] text-[#06d6a0] hover:bg-[#06d6a0]/10"
                  >
                    {copiedStates['cicd'] ? (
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
                {blueprint.cicd.secrets?.required && blueprint.cicd.secrets.required.length > 0 && (
                  <div className="mt-4 p-3 bg-[#1a1a2e] rounded border border-[#4361ee]/20">
                    <p className="text-xs text-gray-400 mb-2">
                      <span className="text-[#06d6a0] font-semibold">Required Secrets:</span>
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {blueprint.cicd.secrets.required.map((secret, idx) => (
                        <Badge key={idx} variant="outline" className="border-[#4361ee] text-[#4361ee]">
                          {secret}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Scaling & Reliability */}
          {blueprint?.scaling && (
            <AccordionItem value="scaling" className="bg-[#16213e] border-[#4361ee]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiTrendingUp className="text-[#4361ee]" />
                  Scaling & Reliability Strategy
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-4">
                {Object.entries(blueprint.scaling).map(([key, value]) => (
                  value && (
                    <div key={key} className="p-4 bg-[#1a1a2e] rounded-lg border border-[#4361ee]/20">
                      <h4 className="text-sm font-semibold text-[#06d6a0] mb-2 capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </h4>
                      <pre className="text-gray-300 text-sm whitespace-pre-wrap">
                        {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
                      </pre>
                    </div>
                  )
                ))}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Cost Optimization */}
          {blueprint?.cost && (
            <AccordionItem value="cost" className="bg-[#16213e] border-[#4361ee]/20 rounded-lg px-6">
              <AccordionTrigger className="text-lg font-semibold text-white hover:no-underline py-4">
                <div className="flex items-center gap-3">
                  <FiDollarSign className="text-[#4361ee]" />
                  Cost Optimization
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-6 space-y-4">
                {blueprint.cost.costCategory && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 text-sm">Cost Category:</span>
                    <Badge className="bg-[#4361ee]">{blueprint.cost.costCategory}</Badge>
                  </div>
                )}
                {blueprint.cost.quickWins && blueprint.cost.quickWins.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-[#06d6a0]">Quick Wins:</h4>
                    <ul className="space-y-1">
                      {blueprint.cost.quickWins.map((win, idx) => (
                        <li key={idx} className="text-gray-400 text-sm flex gap-2">
                          <span className="text-[#06d6a0]">•</span>
                          <span>{win}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {blueprint.cost.optimizationSuggestions && blueprint.cost.optimizationSuggestions.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-[#06d6a0]">Optimization Suggestions:</h4>
                    <ul className="space-y-1">
                      {blueprint.cost.optimizationSuggestions.map((suggestion, idx) => (
                        <li key={idx} className="text-gray-400 text-sm flex gap-2">
                          <span className="text-[#06d6a0]">•</span>
                          <span>{typeof suggestion === 'string' ? suggestion : JSON.stringify(suggestion)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>

        {/* Sticky Download Bar */}
        <div className="fixed bottom-0 left-0 right-0 bg-[#16213e] border-t border-[#4361ee]/20 shadow-lg">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between max-w-6xl">
            <p className="text-gray-400 text-sm">Download your blueprint</p>
            <div className="flex gap-3">
              <Button
                onClick={handleDownloadMarkdown}
                variant="outline"
                className="border-[#06d6a0] text-[#06d6a0] hover:bg-[#06d6a0]/10"
              >
                <FiDownload className="mr-2" />
                Download as Markdown
              </Button>
              <Button
                onClick={handleDownloadJSON}
                variant="outline"
                className="border-[#4361ee] text-[#4361ee] hover:bg-[#4361ee]/10"
              >
                <FiDownload className="mr-2" />
                Download as JSON
              </Button>
            </div>
          </div>
        </div>

        {/* Bottom spacing for sticky bar */}
        <div className="h-20"></div>
      </div>
    </div>
  )
}
