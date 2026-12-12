import type { Shelter } from '../../types'

export function findEligibleShelters(
  shelters: Shelter[],
  requiredCapacity = 0,
): Shelter[] {
  return shelters.filter(
    (shelter) =>
      shelter.status === 'open' &&
      shelter.resources.availableCapacity >= requiredCapacity &&
      shelter.resources.availableCapacity > 0,
  )
}
