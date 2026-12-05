import { iconInlineProps } from '@genshin-optimizer/common/svgicons'
import { SolidToggleButtonGroup } from '@genshin-optimizer/common/ui'
import { clamp } from '@genshin-optimizer/common/util'
import type { SubstatKey } from '@genshin-optimizer/gi/consts'
import { allSubstatKeys } from '@genshin-optimizer/gi/consts'
import type { EffWeightStep } from '@genshin-optimizer/gi/db'
import { effWeightSteps } from '@genshin-optimizer/gi/db'
import { useDatabase, useDisplayArtifact } from '@genshin-optimizer/gi/db-ui'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import { Box, Button, ButtonBase, ToggleButton } from '@mui/material'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { ArtifactStatWithUnit } from './ArtifactStatKeyDisplay'

const keys1 = allSubstatKeys.slice(0, 6)
const keys2 = allSubstatKeys.slice(6)

function roundWeight(val: number): number {
  return Math.round(clamp(val, 0, 1) * 100) / 100
}

function formatWeight(val: number): string {
  const rounded = roundWeight(val)
  const str = Number(rounded.toFixed(2)).toString()
  return str.includes('.') ? str : `${str}.0`
}

export function RollValueHeader() {
  const { t } = useTranslation(['artifact', 'ui'])
  const database = useDatabase()
  const { effWeights, effWeightStep = 0.25 } = useDisplayArtifact()
  const hasCustomWeights = useMemo(
    () =>
      Object.values(effWeights).some(
        (w) => typeof w === 'number' && w > 0 && w < 1
      ),
    [effWeights]
  )

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
        mb: 0.5,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Trans t={t} i18nKey="subheadings.rollvalue" />
        {hasCustomWeights && (
          <Button
            size="small"
            color="info"
            variant="text"
            sx={{ py: 0, px: 0.75, minHeight: 0, lineHeight: 1.5 }}
            onClick={() => database.displayArtifact.set({ effWeights: {} })}
          >
            Reset (1.0)
          </Button>
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
        <Box
          component="span"
          sx={{
            fontSize: '0.75rem',
            color: 'text.secondary',
          }}
        >
          Step
        </Box>
        <SolidToggleButtonGroup
          exclusive
          size="small"
          aria-label="Weight step size"
          value={effWeightStep}
          onChange={(_e, val: EffWeightStep | null) => {
            if (val !== null)
              database.displayArtifact.set({ effWeightStep: val })
          }}
        >
          {effWeightSteps.map((step) => (
            <ToggleButton
              key={step}
              value={step}
              sx={{
                py: 0.15,
                px: 0.85,
                fontSize: '0.75rem',
                lineHeight: 1.4,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {step}
            </ToggleButton>
          ))}
        </SolidToggleButtonGroup>
      </Box>
    </Box>
  )
}

function SubstatWeightSegment({
  statKey,
  effectiveWeight,
  weightStep,
  onToggle,
  onWeightChange,
  renderLabel,
  isFirst,
}: {
  statKey: SubstatKey
  effectiveWeight: number
  weightStep: number
  onToggle: () => void
  onWeightChange: (weight: number) => void
  renderLabel?: (key: SubstatKey) => ReactNode
  isFirst: boolean
}) {
  const [draft, setDraft] = useState(() => formatWeight(effectiveWeight))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(formatWeight(effectiveWeight))
  }, [effectiveWeight, focused])

  const isOff = effectiveWeight <= 0
  const isPartial = effectiveWeight > 0 && effectiveWeight < 1

  const commitDraft = () => {
    const trimmed = draft.trim()
    if (trimmed === '' || trimmed === '.') {
      setDraft(formatWeight(effectiveWeight))
      return
    }
    const parsed = Number.parseFloat(trimmed)
    if (!Number.isFinite(parsed)) {
      setDraft(formatWeight(effectiveWeight))
      return
    }
    const clamped = roundWeight(parsed)
    onWeightChange(clamped)
    setDraft(formatWeight(clamped))
  }

  const applyStep = (direction: 1 | -1) => {
    const next = roundWeight(effectiveWeight + direction * weightStep)
    if (next !== effectiveWeight) {
      onWeightChange(next)
      setDraft(formatWeight(next))
    }
  }

  return (
    <Box
      sx={(theme) => {
        const palette = isOff
          ? theme.palette.secondary
          : isPartial
            ? theme.palette.info
            : theme.palette.success
        return {
          display: 'flex',
          alignItems: 'stretch',
          flex: '1 1 auto',
          minWidth: 0,
          bgcolor: palette.main,
          color: palette.contrastText,
          borderLeft: isFirst ? 'none' : `1px solid ${theme.palette.divider}`,
          transition: 'background-color 0.25s ease',
        }
      }}
    >
      <ButtonBase
        onClick={onToggle}
        aria-pressed={!isOff}
        title="Click to toggle stat on/off"
        sx={(theme) => {
          const palette = isOff
            ? theme.palette.secondary
            : isPartial
              ? theme.palette.info
              : theme.palette.success
          return {
            ...theme.typography.button,
            fontSize: theme.typography.pxToRem(13),
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.75,
            px: '7px',
            py: '7px',
            minWidth: 0,
            transition: 'background-color 0.25s ease',
            '&:hover': {
              bgcolor: palette.dark,
            },
          }
        }}
      >
        <StatIcon statKey={statKey} iconProps={iconInlineProps} />
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {renderLabel ? (
            renderLabel(statKey)
          ) : (
            <ArtifactStatWithUnit statKey={statKey} />
          )}
        </Box>
      </ButtonBase>
      <Box
        sx={(theme) => ({
          display: 'flex',
          alignItems: 'stretch',
          bgcolor: 'rgba(0,0,0,0.18)',
          borderLeft: `1px solid ${theme.palette.divider}`,
          flexShrink: 0,
        })}
      >
        <Box
          component="input"
          type="text"
          inputMode="decimal"
          aria-label={`${statKey} RV multiplier`}
          title="Type any weight from 0 to 1"
          value={draft}
          onFocus={(e) => {
            setFocused(true)
            e.currentTarget.select()
          }}
          onBlur={() => {
            setFocused(false)
            commitDraft()
          }}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const raw = e.currentTarget.value
            if (!/^\d*\.?\d*$/.test(raw)) return
            setDraft(raw)
            if (raw !== '' && raw !== '.' && !raw.endsWith('.')) {
              const parsed = Number.parseFloat(raw)
              if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
                onWeightChange(roundWeight(parsed))
              }
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitDraft()
              e.currentTarget.blur()
            } else if (e.key === 'Escape') {
              setDraft(formatWeight(effectiveWeight))
              e.currentTarget.blur()
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              applyStep(1)
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              applyStep(-1)
            }
          }}
          sx={{
            width: 34,
            border: 0,
            outline: 0,
            px: 0.25,
            py: 0,
            bgcolor: 'transparent',
            color: 'inherit',
            opacity: isOff && !focused ? 0.65 : 1,
            font: 'inherit',
            fontSize: '0.78rem',
            fontWeight: 600,
            textAlign: 'center',
            fontVariantNumeric: 'tabular-nums',
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.08)',
            },
            '&:focus': {
              bgcolor: 'rgba(255,255,255,0.16)',
            },
          }}
        />
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            borderLeft: '1px solid rgba(255,255,255,0.12)',
            width: 16,
          }}
        >
          <ButtonBase
            aria-label={`Increase ${statKey} weight`}
            title={`+${weightStep}`}
            disabled={effectiveWeight >= 1}
            onClick={(e) => {
              e.stopPropagation()
              applyStep(1)
            }}
            sx={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: effectiveWeight >= 1 ? 0.3 : 0.85,
              '&:hover': { bgcolor: 'rgba(255,255,255,0.14)', opacity: 1 },
            }}
          >
            <KeyboardArrowUpIcon sx={{ fontSize: 13 }} />
          </ButtonBase>
          <ButtonBase
            aria-label={`Decrease ${statKey} weight`}
            title={`-${weightStep}`}
            disabled={effectiveWeight <= 0}
            onClick={(e) => {
              e.stopPropagation()
              applyStep(-1)
            }}
            sx={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              opacity: effectiveWeight <= 0 ? 0.3 : 0.85,
              '&:hover': { bgcolor: 'rgba(255,255,255,0.14)', opacity: 1 },
            }}
          >
            <KeyboardArrowDownIcon sx={{ fontSize: 13 }} />
          </ButtonBase>
        </Box>
      </Box>
    </Box>
  )
}

export function SubstatWeightToggle({
  renderLabel,
}: {
  renderLabel?: (key: SubstatKey) => ReactNode
}) {
  const database = useDatabase()
  const { effFilter, effWeights, effWeightStep = 0.25 } = useDisplayArtifact()
  const selectedSet = useMemo(() => new Set(effFilter), [effFilter])

  const getEffectiveWeight = (key: SubstatKey) => {
    if (!selectedSet.has(key)) return 0
    const w = effWeights[key]
    return typeof w === 'number' && Number.isFinite(w) ? roundWeight(w) : 1
  }

  const handleWeightChange = (key: SubstatKey, weight: number) => {
    const clamped = roundWeight(weight)
    if (clamped <= 0) {
      database.displayArtifact.set({
        effFilter: effFilter.filter((k) => k !== key),
      })
      return
    }
    const nextFilter = effFilter.includes(key) ? effFilter : [...effFilter, key]
    const nextWeights = { ...effWeights }
    if (clamped >= 1) delete nextWeights[key]
    else nextWeights[key] = clamped
    database.displayArtifact.set({
      effFilter: nextFilter,
      effWeights: nextWeights,
    })
  }

  const handleToggleKey = (key: SubstatKey) => {
    if (effFilter.includes(key)) {
      database.displayArtifact.set({
        effFilter: effFilter.filter((k) => k !== key),
      })
    } else {
      const stored = effWeights[key]
      const nextWeights = { ...effWeights }
      if (typeof stored === 'number' && stored <= 0) delete nextWeights[key]
      database.displayArtifact.set({
        effFilter: [...effFilter, key],
        effWeights: nextWeights,
      })
    }
  }

  const rowSx = (theme: { palette: { divider: string } }) => ({
    display: 'flex',
    flexWrap: 'wrap' as const,
    borderRadius: 1,
    overflow: 'hidden',
    border: `1px solid ${theme.palette.divider}`,
  })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box sx={rowSx}>
        {keys1.map((key, idx) => (
          <SubstatWeightSegment
            key={key}
            statKey={key}
            effectiveWeight={getEffectiveWeight(key)}
            weightStep={effWeightStep}
            onToggle={() => handleToggleKey(key)}
            onWeightChange={(w) => handleWeightChange(key, w)}
            renderLabel={renderLabel}
            isFirst={idx === 0}
          />
        ))}
      </Box>
      <Box sx={rowSx}>
        {keys2.map((key, idx) => (
          <SubstatWeightSegment
            key={key}
            statKey={key}
            effectiveWeight={getEffectiveWeight(key)}
            weightStep={effWeightStep}
            onToggle={() => handleToggleKey(key)}
            onWeightChange={(w) => handleWeightChange(key, w)}
            renderLabel={renderLabel}
            isFirst={idx === 0}
          />
        ))}
      </Box>
    </Box>
  )
}
