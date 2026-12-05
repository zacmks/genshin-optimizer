import {
  zodEnumWithDefault,
  zodFilteredArray,
  zodObjectSchema,
} from '@genshin-optimizer/common/database'
import type { SubstatKey } from '@genshin-optimizer/gi/consts'
import { allSubstatKeys } from '@genshin-optimizer/gi/consts'
import {
  artifactSortKeys,
  filterOptionSchema,
  initialFilterOption,
} from '@genshin-optimizer/gi/schema'
import { z } from 'zod'
import type { ArtCharDatabase } from '../ArtCharDatabase'
import { DataEntry } from '../DataEntry'

export const effWeightSteps = [0.05, 0.1, 0.15, 0.2, 0.25, 0.5] as const
export type EffWeightStep = (typeof effWeightSteps)[number]

const effWeightStepSchema = z
  .number()
  .refine((v): v is EffWeightStep =>
    (effWeightSteps as readonly number[]).includes(v)
  )
  .catch(0.25)

const effWeightsSchema = z
  .record(z.string(), z.number().finite())
  .transform((rec) => {
    const out: Partial<Record<SubstatKey, number>> = {}
    for (const key of allSubstatKeys) {
      const val = rec[key]
      if (typeof val === 'number' && Number.isFinite(val)) {
        out[key] = Math.round(Math.max(0, Math.min(1, val)) * 100) / 100
      }
    }
    return out
  })
  .catch({})

const displayArtifactSchema = z.object({
  filterOption: zodObjectSchema(filterOptionSchema),
  ascending: z.boolean().catch(false),
  sortType: zodEnumWithDefault(artifactSortKeys, 'rarity'),
  effFilter: zodFilteredArray(allSubstatKeys, [...allSubstatKeys]),
  effWeights: effWeightsSchema,
  effWeightStep: effWeightStepSchema,
})
export type IDisplayArtifact = z.infer<typeof displayArtifactSchema>

export class DisplayArtifactEntry extends DataEntry<
  'display_artifact',
  'display_artifact',
  IDisplayArtifact,
  IDisplayArtifact
> {
  constructor(database: ArtCharDatabase) {
    super(
      database,
      'display_artifact',
      () => displayArtifactSchema.parse({}),
      'display_artifact'
    )
  }
  override validate(obj: unknown): IDisplayArtifact | undefined {
    const result = displayArtifactSchema.safeParse(obj)
    return result.success ? result.data : undefined
  }
  override set(
    value:
      | Partial<IDisplayArtifact>
      | ((v: IDisplayArtifact) => Partial<IDisplayArtifact> | undefined)
      | { action: 'reset' }
  ): boolean {
    if ('action' in value) {
      if (value.action === 'reset')
        return super.set({ filterOption: initialFilterOption() })
      return false
    } else return super.set(value)
  }
}
