import type { Ctx } from '../App'
import { T } from '../ui'
import { SideMoney } from './SideMoney'

export const Truck = (ctx: Ctx) => (
  <>
    <T h1>Food truck</T>
    <SideMoney side="truck" ctx={ctx} split />
  </>
)
