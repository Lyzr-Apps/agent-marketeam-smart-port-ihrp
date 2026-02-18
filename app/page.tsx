'use client'

import { useState, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { FiEdit3, FiSearch, FiImage, FiCopy, FiCheck, FiRefreshCw, FiDownload, FiTrendingUp, FiTarget, FiAlertCircle, FiChevronDown, FiChevronUp, FiActivity, FiLayers, FiZap } from 'react-icons/fi'
import { HiOutlineDocumentText, HiOutlineSparkles } from 'react-icons/hi'

// ─── AGENT IDS ───────────────────────────────────────────────────
const CONTENT_WRITER_ID = '6995d7904a9c68de2584b902'
const SEO_ANALYST_ID = '6995d790795c5006ef214f99'
const GRAPHIC_DESIGNER_ID = '6995d7907137f607943cfe29'

// ─── THEME ───────────────────────────────────────────────────────
const THEME = {
  background: 'hsl(30, 40%, 98%)',
  foreground: 'hsl(20, 40%, 10%)',
  card: 'hsl(30, 40%, 96%)',
  primary: 'hsl(24, 95%, 53%)',
  primaryForeground: 'hsl(30, 40%, 98%)',
  secondary: 'hsl(30, 35%, 92%)',
  accent: 'hsl(12, 80%, 50%)',
  muted: 'hsl(30, 30%, 90%)',
  mutedForeground: 'hsl(20, 25%, 45%)',
  border: 'hsl(30, 35%, 88%)',
  input: 'hsl(30, 30%, 80%)',
  ring: 'hsl(24, 95%, 53%)',
}

const GLASS_CARD: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.75)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '1px solid rgba(255, 255, 255, 0.18)',
  borderRadius: '0.875rem',
  boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
}

const GRADIENT_BG: React.CSSProperties = {
  background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)',
}

// ─── INTERFACES ──────────────────────────────────────────────────
interface ContentResult {
  title?: string
  content_type?: string
  content?: string
  word_count?: number
  summary?: string
  hashtags?: string
}

interface SeoResult {
  seo_score?: number
  readability_score?: number
  primary_keywords?: string
  secondary_keywords?: string
  meta_description?: string
  optimization_tips?: string
  content_analysis?: string
  keyword_density?: string
}

interface GraphicResult {
  description?: string
  style?: string
  prompt_used?: string
}

// ─── SAMPLE DATA ─────────────────────────────────────────────────
const SAMPLE_CONTENT: ContentResult = {
  title: 'The Future of AI in Digital Marketing',
  content_type: 'Blog Post',
  content: '# The Future of AI in Digital Marketing\n\nArtificial intelligence is reshaping the landscape of digital marketing in profound ways. From personalized customer experiences to predictive analytics, AI-powered tools are enabling marketers to achieve unprecedented levels of efficiency and engagement.\n\n## Key Trends\n\n- **Hyper-Personalization:** AI algorithms analyze vast amounts of user data to deliver tailored content, product recommendations, and messaging at scale.\n- **Predictive Analytics:** Machine learning models forecast customer behavior, enabling proactive campaign strategies.\n- **Content Automation:** Natural language generation tools create draft copy, social posts, and email campaigns in seconds.\n- **Chatbots & Conversational AI:** Intelligent assistants handle customer queries 24/7, improving satisfaction and reducing response times.\n\n## Why It Matters\n\nMarketers who adopt AI-driven strategies see measurable improvements in ROI, customer retention, and brand loyalty. The key is to start small, experiment often, and scale what works.\n\n## Conclusion\n\nThe future belongs to marketers who embrace AI as a collaborator, not a replacement. By combining human creativity with machine intelligence, brands can build deeper connections and drive sustainable growth.',
  word_count: 842,
  summary: 'An in-depth look at how artificial intelligence is transforming digital marketing through personalization, predictive analytics, content automation, and conversational AI.',
  hashtags: '#AIMarketing, #DigitalMarketing, #MarTech, #ContentAutomation, #FutureOfMarketing',
}

const SAMPLE_SEO: SeoResult = {
  seo_score: 78,
  readability_score: 85,
  primary_keywords: 'AI marketing, digital marketing AI, artificial intelligence marketing',
  secondary_keywords: 'predictive analytics, content automation, chatbots, personalization',
  meta_description: 'Discover how AI is transforming digital marketing with hyper-personalization, predictive analytics, and content automation. Learn strategies to stay ahead.',
  optimization_tips: 'Add more internal links to related content pages\nInclude alt text for all images\nOptimize header tags with primary keywords\nAdd structured data markup for better search visibility\nIncrease content length to 1500+ words for competitive keywords\nAdd FAQ section to target featured snippets',
  content_analysis: 'The content covers key AI marketing trends effectively. The structure uses appropriate headings and bullet points for readability. Consider adding more specific data points, case studies, or statistics to strengthen authority. The introduction could include a hook question to increase engagement.',
  keyword_density: 'AI marketing: 2.3%, digital marketing: 1.8%, personalization: 1.2%, predictive analytics: 0.9%, content automation: 0.7%',
}

// ─── HELPERS ─────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1" style={{ color: THEME.foreground }}>{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1" style={{ color: THEME.foreground }}>{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2" style={{ color: THEME.foreground }}>{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm" style={{ color: THEME.foreground }}>{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm" style={{ color: THEME.foreground }}>{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed" style={{ color: THEME.foreground }}>{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function parseCommaSeparated(str: string | undefined): string[] {
  if (!str) return []
  return str.split(',').map(s => s.trim()).filter(Boolean)
}

function parseNewlineSeparated(str: string | undefined): string[] {
  if (!str) return []
  return str.split('\n').map(s => s.trim()).filter(Boolean)
}

function getScoreColor(score: number): string {
  if (score < 40) return '#ef4444'
  if (score < 70) return '#f59e0b'
  return '#22c55e'
}

// ─── SEO SCORE CIRCLE ────────────────────────────────────────────

function SeoScoreCircle({ score, label }: { score: number; label: string }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const clampedScore = Math.max(0, Math.min(100, score))
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference
  const color = getScoreColor(clampedScore)

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: 130, height: 130 }}>
        <svg width="130" height="130" viewBox="0 0 130 130">
          <circle
            cx="65" cy="65" r={radius}
            fill="none"
            stroke={THEME.muted}
            strokeWidth="10"
          />
          <circle
            cx="65" cy="65" r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 65 65)"
            style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{clampedScore}</span>
          <span className="text-xs" style={{ color: THEME.mutedForeground }}>/100</span>
        </div>
      </div>
      <span className="text-sm font-medium" style={{ color: THEME.foreground }}>{label}</span>
    </div>
  )
}

// ─── SKELETON LOADERS ────────────────────────────────────────────

function SkeletonBlock() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="h-6 rounded-lg w-3/4" style={{ background: THEME.muted }} />
      <div className="h-4 rounded-lg w-full" style={{ background: THEME.muted }} />
      <div className="h-4 rounded-lg w-full" style={{ background: THEME.muted }} />
      <div className="h-4 rounded-lg w-5/6" style={{ background: THEME.muted }} />
      <div className="h-4 rounded-lg w-full" style={{ background: THEME.muted }} />
      <div className="h-4 rounded-lg w-2/3" style={{ background: THEME.muted }} />
    </div>
  )
}

function SkeletonImage() {
  return (
    <div className="animate-pulse flex items-center justify-center rounded-xl" style={{ background: THEME.muted, height: 360 }}>
      <FiImage size={48} style={{ color: THEME.mutedForeground, opacity: 0.4 }} />
    </div>
  )
}

// ─── TAB BUTTON ──────────────────────────────────────────────────

function TabButton({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-200 border-b-2 whitespace-nowrap"
      style={{
        color: active ? THEME.primary : THEME.mutedForeground,
        borderBottomColor: active ? THEME.primary : 'transparent',
      }}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

// ─── AGENT INFO PANEL ────────────────────────────────────────────

function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CONTENT_WRITER_ID, name: 'Content Writer Agent', purpose: 'Generates blog posts, social copy, and marketing content' },
    { id: SEO_ANALYST_ID, name: 'SEO Analyst Agent', purpose: 'Analyzes content for SEO performance and optimization' },
    { id: GRAPHIC_DESIGNER_ID, name: 'Graphic Designer Agent', purpose: 'Creates marketing visuals and promotional images' },
  ]
  const [open, setOpen] = useState(false)

  return (
    <div style={{ ...GLASS_CARD, marginTop: 16 }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-3"
      >
        <div className="flex items-center gap-2">
          <FiLayers size={16} style={{ color: THEME.primary }} />
          <span className="text-sm font-medium" style={{ color: THEME.foreground }}>Powering Agents</span>
        </div>
        {open ? <FiChevronUp size={16} style={{ color: THEME.mutedForeground }} /> : <FiChevronDown size={16} style={{ color: THEME.mutedForeground }} />}
      </button>
      {open && (
        <div className="px-5 pb-4 space-y-2">
          {agents.map(a => (
            <div key={a.id} className="flex items-center gap-3 py-2 px-3 rounded-lg" style={{ background: activeAgentId === a.id ? 'rgba(234,88,12,0.08)' : 'transparent' }}>
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: activeAgentId === a.id ? THEME.primary : THEME.muted }}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: THEME.foreground }}>{a.name}</p>
                <p className="text-xs truncate" style={{ color: THEME.mutedForeground }}>{a.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── CONTENT WRITER TAB ──────────────────────────────────────────

function ContentWriterTab({
  sampleMode,
  onAgentActive,
  sessionIdRef,
  agentEvents,
}: {
  sampleMode: boolean
  onAgentActive: (id: string | null) => void
  sessionIdRef: React.MutableRefObject<string | null>
  agentEvents: ReturnType<typeof useLyzrAgentEvents>
}) {
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Professional')
  const [contentType, setContentType] = useState('Blog Post')
  const [audience, setAudience] = useState('')
  const [wordCount, setWordCount] = useState(800)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ContentResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const displayResult = sampleMode && !result ? SAMPLE_CONTENT : result

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    onAgentActive(CONTENT_WRITER_ID)
    agentEvents.setProcessing(true)

    const message = `Write a ${contentType} about "${topic}" for ${audience || 'general audience'}. Tone: ${tone}. Target word count: approximately ${wordCount} words.`
    const res = await callAIAgent(message, CONTENT_WRITER_ID)

    if (res.session_id) {
      sessionIdRef.current = res.session_id
    }

    if (res.success && res.response?.result) {
      setResult(res.response.result as ContentResult)
    } else {
      setError(res.error || res.response?.message || 'Failed to generate content. Please try again.')
    }
    setLoading(false)
    agentEvents.setProcessing(false)
    onAgentActive(null)
  }

  const handleCopy = async (text: string) => {
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const tones = ['Professional', 'Casual', 'Persuasive', 'Informative']
  const contentTypes = ['Blog Post', 'Social Caption', 'Ad Copy', 'Email']

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Input Form */}
      <div className="lg:col-span-2" style={GLASS_CARD}>
        <div className="p-6 space-y-5">
          <h3 className="text-lg font-semibold flex items-center gap-2" style={{ color: THEME.foreground }}>
            <FiEdit3 size={18} style={{ color: THEME.primary }} />
            Content Brief
          </h3>

          {/* Topic */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Topic</label>
            <input
              type="text"
              placeholder="e.g., The Future of AI in Marketing"
              value={sampleMode && !topic ? 'The Future of AI in Digital Marketing' : topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              onFocus={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.ring}` }}
              onBlur={(e) => { e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          {/* Tone */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Tone</label>
            <div className="relative">
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none appearance-none transition-all duration-200 cursor-pointer"
                style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              >
                {tones.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <FiChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: THEME.mutedForeground }} />
            </div>
          </div>

          {/* Content Type */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Content Type</label>
            <div className="relative">
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value)}
                className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none appearance-none transition-all duration-200 cursor-pointer"
                style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              >
                {contentTypes.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <FiChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: THEME.mutedForeground }} />
            </div>
          </div>

          {/* Target Audience */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Target Audience</label>
            <input
              type="text"
              placeholder="e.g., Marketing professionals"
              value={sampleMode && !audience ? 'Marketing professionals and CMOs' : audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              onFocus={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.ring}` }}
              onBlur={(e) => { e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          {/* Word Count Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Word Count</label>
              <span className="text-sm font-semibold px-2 py-0.5 rounded-md" style={{ background: THEME.secondary, color: THEME.primary }}>{wordCount}</span>
            </div>
            <input
              type="range"
              min={200}
              max={2000}
              step={100}
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{ background: `linear-gradient(to right, ${THEME.primary} 0%, ${THEME.primary} ${((wordCount - 200) / 1800) * 100}%, ${THEME.muted} ${((wordCount - 200) / 1800) * 100}%, ${THEME.muted} 100%)` }}
            />
            <div className="flex justify-between text-xs" style={{ color: THEME.mutedForeground }}>
              <span>200</span>
              <span>2000</span>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading || (!topic.trim() && !sampleMode)}
            className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-[0.875rem] text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: THEME.primary, color: THEME.primaryForeground }}
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.filter = 'brightness(1.1)' }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none' }}
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating...
              </>
            ) : (
              <>
                <FiEdit3 size={16} />
                Generate Content
              </>
            )}
          </button>
        </div>
      </div>

      {/* Output Preview */}
      <div className="lg:col-span-3" style={GLASS_CARD}>
        <div className="p-6">
          {/* Header with actions */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold" style={{ color: THEME.foreground }}>Content Preview</h3>
            {displayResult && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy(displayResult?.content || '')}
                  className="p-2 rounded-lg transition-all duration-200"
                  style={{ background: THEME.secondary }}
                  title="Copy content"
                >
                  {copied ? <FiCheck size={16} style={{ color: '#22c55e' }} /> : <FiCopy size={16} style={{ color: THEME.mutedForeground }} />}
                </button>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="p-2 rounded-lg transition-all duration-200"
                  style={{ background: THEME.secondary }}
                  title="Regenerate"
                >
                  <FiRefreshCw size={16} style={{ color: THEME.mutedForeground }} className={loading ? 'animate-spin' : ''} />
                </button>
              </div>
            )}
          </div>

          {/* Loading State */}
          {loading && <SkeletonBlock />}

          {/* Error State */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
              <FiAlertCircle size={18} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
              <div>
                <p className="text-sm font-medium" style={{ color: '#dc2626' }}>Generation Failed</p>
                <p className="text-xs mt-1" style={{ color: '#b91c1c' }}>{error}</p>
                <button
                  onClick={handleGenerate}
                  className="text-xs mt-2 underline"
                  style={{ color: THEME.primary }}
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && !displayResult && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <HiOutlineDocumentText size={48} style={{ color: THEME.mutedForeground, opacity: 0.4 }} />
              <p className="mt-4 text-sm font-medium" style={{ color: THEME.mutedForeground }}>Fill in your brief to generate content</p>
              <p className="mt-1 text-xs" style={{ color: THEME.mutedForeground, opacity: 0.7 }}>Choose a topic, tone, and content type to get started</p>
            </div>
          )}

          {/* Success State */}
          {!loading && !error && displayResult && (
            <div className="space-y-4">
              {/* Title */}
              {displayResult.title && (
                <h2 className="text-xl font-bold" style={{ color: THEME.foreground }}>{displayResult.title}</h2>
              )}

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {displayResult.content_type && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: THEME.secondary, color: THEME.foreground }}>
                    {displayResult.content_type}
                  </span>
                )}
                {displayResult.word_count != null && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: THEME.secondary, color: THEME.mutedForeground }}>
                    {displayResult.word_count} words
                  </span>
                )}
              </div>

              {/* Summary */}
              {displayResult.summary && (
                <div className="p-4 rounded-xl" style={{ background: THEME.secondary, border: `1px solid ${THEME.border}` }}>
                  <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Summary</p>
                  <p className="text-sm leading-relaxed" style={{ color: THEME.foreground }}>{displayResult.summary}</p>
                </div>
              )}

              {/* Content */}
              {displayResult.content && (
                <div className="pt-2 max-h-[400px] overflow-y-auto pr-2">
                  {renderMarkdown(displayResult.content)}
                </div>
              )}

              {/* Hashtags */}
              {displayResult.hashtags && (
                <div className="pt-3 border-t" style={{ borderColor: THEME.border }}>
                  <p className="text-xs font-semibold mb-2" style={{ color: THEME.mutedForeground }}>Hashtags</p>
                  <div className="flex flex-wrap gap-2">
                    {parseCommaSeparated(displayResult.hashtags).map((tag, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all duration-200"
                        style={{ background: 'rgba(234,88,12,0.08)', color: THEME.primary }}
                        onClick={() => handleCopy(tag)}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── SEO ANALYZER TAB ────────────────────────────────────────────

function SeoAnalyzerTab({
  sampleMode,
  onAgentActive,
  sessionIdRef,
  agentEvents,
}: {
  sampleMode: boolean
  onAgentActive: (id: string | null) => void
  sessionIdRef: React.MutableRefObject<string | null>
  agentEvents: ReturnType<typeof useLyzrAgentEvents>
}) {
  const [content, setContent] = useState('')
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SeoResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const displayResult = sampleMode && !result ? SAMPLE_SEO : result

  const handleAnalyze = async () => {
    if (!content.trim() && !keyword.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    onAgentActive(SEO_ANALYST_ID)
    agentEvents.setProcessing(true)

    const message = content.trim()
      ? `Analyze the following content for SEO optimization:\n\n${content}`
      : `Analyze SEO opportunities for the keyword/topic: "${keyword}"`
    const res = await callAIAgent(message, SEO_ANALYST_ID)

    if (res.session_id) {
      sessionIdRef.current = res.session_id
    }

    if (res.success && res.response?.result) {
      setResult(res.response.result as SeoResult)
    } else {
      setError(res.error || res.response?.message || 'Failed to analyze SEO. Please try again.')
    }
    setLoading(false)
    agentEvents.setProcessing(false)
    onAgentActive(null)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Input */}
      <div className="lg:col-span-2" style={GLASS_CARD}>
        <div className="p-6 space-y-5">
          <h3 className="text-lg font-semibold flex items-center gap-2" style={{ color: THEME.foreground }}>
            <FiSearch size={18} style={{ color: THEME.primary }} />
            SEO Analysis
          </h3>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Content to Analyze</label>
            <textarea
              placeholder="Paste your content here for SEO analysis..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none resize-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              onFocus={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.ring}` }}
              onBlur={(e) => { e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1" style={{ background: THEME.border }} />
            <span className="text-xs" style={{ color: THEME.mutedForeground }}>OR</span>
            <div className="h-px flex-1" style={{ background: THEME.border }} />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Keyword / Topic</label>
            <input
              type="text"
              placeholder="e.g., AI marketing strategies"
              value={sampleMode && !keyword ? 'AI marketing strategies' : keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              onFocus={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.ring}` }}
              onBlur={(e) => { e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          <button
            onClick={handleAnalyze}
            disabled={loading || (!content.trim() && !keyword.trim() && !sampleMode)}
            className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-[0.875rem] text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: THEME.primary, color: THEME.primaryForeground }}
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.filter = 'brightness(1.1)' }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none' }}
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <FiSearch size={16} />
                Analyze SEO
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results */}
      <div className="lg:col-span-3" style={GLASS_CARD}>
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4" style={{ color: THEME.foreground }}>Analysis Report</h3>

          {/* Loading */}
          {loading && <SkeletonBlock />}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
              <FiAlertCircle size={18} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
              <div>
                <p className="text-sm font-medium" style={{ color: '#dc2626' }}>Analysis Failed</p>
                <p className="text-xs mt-1" style={{ color: '#b91c1c' }}>{error}</p>
                <button onClick={handleAnalyze} className="text-xs mt-2 underline" style={{ color: THEME.primary }}>Try again</button>
              </div>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && !displayResult && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <FiTrendingUp size={48} style={{ color: THEME.mutedForeground, opacity: 0.4 }} />
              <p className="mt-4 text-sm font-medium" style={{ color: THEME.mutedForeground }}>Paste content or enter a keyword to analyze</p>
              <p className="mt-1 text-xs" style={{ color: THEME.mutedForeground, opacity: 0.7 }}>Get actionable SEO insights and optimization tips</p>
            </div>
          )}

          {/* Results */}
          {!loading && !error && displayResult && (
            <div className="space-y-6 max-h-[520px] overflow-y-auto pr-2">
              {/* Scores Row */}
              <div className="flex flex-wrap items-center justify-center gap-8 py-2">
                {displayResult.seo_score != null && (
                  <SeoScoreCircle score={displayResult.seo_score} label="SEO Score" />
                )}
                {displayResult.readability_score != null && (
                  <SeoScoreCircle score={displayResult.readability_score} label="Readability" />
                )}
              </div>

              {/* Primary Keywords */}
              {displayResult.primary_keywords && (
                <div>
                  <p className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: THEME.mutedForeground }}>
                    <FiTarget size={14} style={{ color: THEME.primary }} />
                    Primary Keywords
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {parseCommaSeparated(displayResult.primary_keywords).map((kw, i) => (
                      <span key={i} className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: THEME.secondary, color: THEME.foreground }}>{kw}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Secondary Keywords */}
              {displayResult.secondary_keywords && (
                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: THEME.mutedForeground }}>Secondary Keywords</p>
                  <div className="flex flex-wrap gap-2">
                    {parseCommaSeparated(displayResult.secondary_keywords).map((kw, i) => (
                      <span key={i} className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(234,88,12,0.06)', color: THEME.mutedForeground }}>{kw}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Meta Description */}
              {displayResult.meta_description && (
                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: THEME.mutedForeground }}>Suggested Meta Description</p>
                  <div className="p-4 rounded-xl" style={{ background: THEME.secondary, border: `1px solid ${THEME.border}` }}>
                    <p className="text-sm leading-relaxed" style={{ color: THEME.foreground }}>{displayResult.meta_description}</p>
                    <p className="text-xs mt-2" style={{ color: THEME.mutedForeground }}>{displayResult.meta_description.length} / 160 characters</p>
                  </div>
                </div>
              )}

              {/* Optimization Tips */}
              {displayResult.optimization_tips && (
                <div>
                  <p className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: THEME.mutedForeground }}>
                    <FiZap size={14} style={{ color: THEME.primary }} />
                    Optimization Tips
                  </p>
                  <div className="space-y-2">
                    {parseNewlineSeparated(displayResult.optimization_tips).map((tip, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}` }}>
                        <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold" style={{ background: THEME.primary, color: THEME.primaryForeground }}>{i + 1}</span>
                        <p className="text-sm leading-relaxed pt-0.5" style={{ color: THEME.foreground }}>{tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Content Analysis */}
              {displayResult.content_analysis && (
                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: THEME.mutedForeground }}>Content Analysis</p>
                  <div className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}` }}>
                    {renderMarkdown(displayResult.content_analysis)}
                  </div>
                </div>
              )}

              {/* Keyword Density */}
              {displayResult.keyword_density && (
                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: THEME.mutedForeground }}>Keyword Density</p>
                  <div className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}` }}>
                    {renderMarkdown(displayResult.keyword_density)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── GRAPHICS STUDIO TAB ─────────────────────────────────────────

function GraphicsStudioTab({
  sampleMode,
  onAgentActive,
  sessionIdRef,
  agentEvents,
}: {
  sampleMode: boolean
  onAgentActive: (id: string | null) => void
  sessionIdRef: React.MutableRefObject<string | null>
  agentEvents: ReturnType<typeof useLyzrAgentEvents>
}) {
  const [description, setDescription] = useState('')
  const [style, setStyle] = useState('Modern')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<GraphicResult | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const styles = ['Modern', 'Vintage', 'Bold', 'Minimal', 'Abstract']

  const handleGenerate = async () => {
    if (!description.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    setImageUrl(null)
    onAgentActive(GRAPHIC_DESIGNER_ID)
    agentEvents.setProcessing(true)

    const message = `Generate a ${style} style marketing visual: ${description}`
    const res = await callAIAgent(message, GRAPHIC_DESIGNER_ID)

    if (res.session_id) {
      sessionIdRef.current = res.session_id
    }

    if (res.success) {
      if (res.response?.result) {
        setResult(res.response.result as GraphicResult)
      }
      const files = res.module_outputs?.artifact_files
      if (Array.isArray(files) && files.length > 0) {
        setImageUrl(files[0]?.file_url ?? null)
      }
    } else {
      setError(res.error || res.response?.message || 'Failed to generate graphic. Please try again.')
    }
    setLoading(false)
    agentEvents.setProcessing(false)
    onAgentActive(null)
  }

  const handleDownload = async (url: string) => {
    try {
      const response = await fetch(url)
      const blob = await response.blob()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `marketing-graphic.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)
    } catch {
      window.open(url, '_blank')
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Input */}
      <div style={GLASS_CARD}>
        <div className="p-6 space-y-5">
          <h3 className="text-lg font-semibold flex items-center gap-2" style={{ color: THEME.foreground }}>
            <FiImage size={18} style={{ color: THEME.primary }} />
            Create Visual
          </h3>

          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Description</label>
            <textarea
              placeholder="Describe the visual you want..."
              value={sampleMode && !description ? 'A vibrant sunset gradient hero banner for a SaaS landing page with abstract geometric shapes and bold typography' : description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-4 py-3 rounded-[0.875rem] text-sm outline-none resize-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.5)', border: `1px solid ${THEME.border}`, color: THEME.foreground }}
              onFocus={(e) => { e.currentTarget.style.boxShadow = `0 0 0 2px ${THEME.ring}` }}
              onBlur={(e) => { e.currentTarget.style.boxShadow = 'none' }}
            />
          </div>

          {/* Style Selector */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" style={{ color: THEME.foreground }}>Style</label>
            <div className="flex flex-wrap gap-2">
              {styles.map(s => (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  className="px-4 py-2 rounded-full text-sm font-medium transition-all duration-200"
                  style={{
                    background: style === s ? THEME.primary : THEME.secondary,
                    color: style === s ? THEME.primaryForeground : THEME.foreground,
                    boxShadow: style === s ? '0 2px 8px rgba(234,88,12,0.3)' : 'none',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || (!description.trim() && !sampleMode)}
            className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-[0.875rem] text-sm font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: THEME.primary, color: THEME.primaryForeground }}
            onMouseEnter={(e) => { if (!loading) e.currentTarget.style.filter = 'brightness(1.1)' }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none' }}
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating...
              </>
            ) : (
              <>
                <FiImage size={16} />
                Generate Graphic
              </>
            )}
          </button>
        </div>
      </div>

      {/* Output */}
      <div style={GLASS_CARD}>
        <div className="p-6">
          {/* Loading */}
          {loading && <SkeletonImage />}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
              <FiAlertCircle size={18} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
              <div>
                <p className="text-sm font-medium" style={{ color: '#dc2626' }}>Generation Failed</p>
                <p className="text-xs mt-1" style={{ color: '#b91c1c' }}>{error}</p>
                <button onClick={handleGenerate} className="text-xs mt-2 underline" style={{ color: THEME.primary }}>Try again</button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && !imageUrl && !result && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <HiOutlineSparkles size={48} style={{ color: THEME.mutedForeground, opacity: 0.4 }} />
              <p className="mt-4 text-sm font-medium" style={{ color: THEME.mutedForeground }}>Describe your vision and let AI create it</p>
              <p className="mt-1 text-xs" style={{ color: THEME.mutedForeground, opacity: 0.7 }}>Choose a style and describe what you need</p>
            </div>
          )}

          {/* Success: Image */}
          {!loading && !error && imageUrl && (
            <div className="space-y-4">
              <div className="relative group">
                <img
                  src={imageUrl}
                  alt={result?.description || 'Generated marketing graphic'}
                  className="w-full rounded-xl object-contain"
                  style={{ maxHeight: 480, border: `1px solid ${THEME.border}` }}
                />
                {/* Overlay actions */}
                <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <button
                    onClick={() => handleDownload(imageUrl)}
                    className="p-2.5 rounded-lg shadow-lg transition-all duration-200"
                    style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)' }}
                    title="Download"
                  >
                    <FiDownload size={16} style={{ color: THEME.foreground }} />
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="p-2.5 rounded-lg shadow-lg transition-all duration-200"
                    style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)' }}
                    title="Regenerate"
                  >
                    <FiRefreshCw size={16} style={{ color: THEME.foreground }} />
                  </button>
                </div>
              </div>

              {/* Image metadata */}
              {result && (
                <div className="space-y-3 pt-2">
                  {result.description && (
                    <div>
                      <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Description</p>
                      <p className="text-sm leading-relaxed" style={{ color: THEME.foreground }}>{result.description}</p>
                    </div>
                  )}
                  {result.style && (
                    <div>
                      <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Style</p>
                      <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: THEME.secondary, color: THEME.foreground }}>{result.style}</span>
                    </div>
                  )}
                  {result.prompt_used && (
                    <div>
                      <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Prompt Used</p>
                      <p className="text-xs p-3 rounded-lg leading-relaxed" style={{ background: THEME.secondary, color: THEME.mutedForeground }}>{result.prompt_used}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Success: Text result only (no image yet) */}
          {!loading && !error && !imageUrl && result && (
            <div className="space-y-3">
              {result.description && (
                <div>
                  <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Description</p>
                  <p className="text-sm leading-relaxed" style={{ color: THEME.foreground }}>{result.description}</p>
                </div>
              )}
              {result.style && (
                <div>
                  <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Style</p>
                  <span className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: THEME.secondary, color: THEME.foreground }}>{result.style}</span>
                </div>
              )}
              {result.prompt_used && (
                <div>
                  <p className="text-xs font-semibold mb-1" style={{ color: THEME.mutedForeground }}>Prompt Used</p>
                  <p className="text-xs p-3 rounded-lg leading-relaxed" style={{ background: THEME.secondary, color: THEME.mutedForeground }}>{result.prompt_used}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN PAGE ───────────────────────────────────────────────────

export default function Page() {
  const [activeTab, setActiveTab] = useState<'content' | 'seo' | 'graphics'>('content')
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showActivity, setShowActivity] = useState(false)
  const sessionIdRef = useRef<string | null>(null)

  const agentEvents = useLyzrAgentEvents(sessionIdRef.current)

  return (
    <div className="min-h-screen font-sans" style={{ ...GRADIENT_BG, color: THEME.foreground, letterSpacing: '-0.01em', lineHeight: '1.55' }}>
      {/* Header / Nav */}
      <header
        className="sticky top-0 z-40"
        style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: `1px solid ${THEME.border}`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between">
            {/* Brand */}
            <div className="flex items-center gap-3 py-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: THEME.primary }}>
                <FiZap size={16} style={{ color: THEME.primaryForeground }} />
              </div>
              <h1 className="text-lg font-bold tracking-tight" style={{ color: THEME.foreground }}>
                Marketing Command Center
              </h1>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-3">
              {/* Sample Data Toggle */}
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <span className="text-xs font-medium" style={{ color: THEME.mutedForeground }}>Sample Data</span>
                <button
                  onClick={() => setSampleMode(!sampleMode)}
                  className="relative inline-flex items-center h-6 w-11 rounded-full transition-colors duration-200"
                  style={{ background: sampleMode ? THEME.primary : THEME.muted }}
                  role="switch"
                  aria-checked={sampleMode}
                >
                  <span
                    className="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200"
                    style={{ transform: sampleMode ? 'translateX(24px)' : 'translateX(4px)' }}
                  />
                </button>
              </label>

              {/* Agent Activity Toggle */}
              <button
                onClick={() => setShowActivity(!showActivity)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                style={{
                  background: showActivity ? 'rgba(234,88,12,0.08)' : THEME.secondary,
                  color: showActivity ? THEME.primary : THEME.mutedForeground,
                }}
              >
                <FiActivity size={14} />
                <span className="hidden sm:inline">Activity</span>
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-0 -mb-px overflow-x-auto">
            <TabButton
              active={activeTab === 'content'}
              icon={<FiEdit3 size={16} />}
              label="Content Writer"
              onClick={() => setActiveTab('content')}
            />
            <TabButton
              active={activeTab === 'seo'}
              icon={<FiSearch size={16} />}
              label="SEO Analyzer"
              onClick={() => setActiveTab('seo')}
            />
            <TabButton
              active={activeTab === 'graphics'}
              icon={<FiImage size={16} />}
              label="Graphics Studio"
              onClick={() => setActiveTab('graphics')}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className={showActivity ? 'grid grid-cols-1 xl:grid-cols-4 gap-6' : ''}>
          {/* Tab Content */}
          <div className={showActivity ? 'xl:col-span-3' : ''}>
            {activeTab === 'content' && (
              <ContentWriterTab
                sampleMode={sampleMode}
                onAgentActive={setActiveAgentId}
                sessionIdRef={sessionIdRef}
                agentEvents={agentEvents}
              />
            )}
            {activeTab === 'seo' && (
              <SeoAnalyzerTab
                sampleMode={sampleMode}
                onAgentActive={setActiveAgentId}
                sessionIdRef={sessionIdRef}
                agentEvents={agentEvents}
              />
            )}
            {activeTab === 'graphics' && (
              <GraphicsStudioTab
                sampleMode={sampleMode}
                onAgentActive={setActiveAgentId}
                sessionIdRef={sessionIdRef}
                agentEvents={agentEvents}
              />
            )}
          </div>

          {/* Agent Activity Panel */}
          {showActivity && (
            <div className="xl:col-span-1">
              <div className="sticky top-[120px]">
                <AgentActivityPanel
                  isConnected={agentEvents.isConnected}
                  events={agentEvents.events}
                  thinkingEvents={agentEvents.thinkingEvents}
                  lastThinkingMessage={agentEvents.lastThinkingMessage}
                  activeAgentId={agentEvents.activeAgentId}
                  activeAgentName={agentEvents.activeAgentName}
                  isProcessing={agentEvents.isProcessing}
                  className="h-[calc(100vh-140px)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Agent Info */}
        <AgentInfoPanel activeAgentId={activeAgentId} />
      </main>
    </div>
  )
}
