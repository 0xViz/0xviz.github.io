import { createBackup } from './lib/appBackup'
import { downloadJson } from './lib/downloadJson'

export function downloadAppBackup() {
  downloadJson(createBackup(localStorage, new Date()), '0xviz-backup')
}
