/** Web yalnızca geliştirme önizlemesi içindir; bildirim yoktur. */
export async function setupChannels() {}
export async function ensurePermission() {
  return false;
}
export async function scheduleRest(_endAt: number) {}
export async function cancelRest() {}
export async function rescheduleSupplements(_db: unknown) {}
export const muteReminders = (_on: boolean) => {};
