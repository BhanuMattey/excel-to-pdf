import toast from 'react-hot-toast'
import { conversionService, r2Service } from '../services/db'

// Conversion history for signed-in users: a record per file, and a copy of the
// output in R2 so it can be downloaded again for 24 hours. History is extra:
// nothing here throws, and a failure never stops or hides a conversion. The
// conversion count is kept on the server when jobs start (/api/jobs/start).

export interface HistoryFile {
  name: string
  size: number
}

export interface HistoryOutput {
  blob: Blob
  /** Name the output is saved under in R2 (its extension sets its type). */
  outputName: string
}

/** Creates a 'processing' record per file before converting. null where that failed. */
export function startHistory(userId: string, files: HistoryFile[]): Promise<(string | null)[]> {
  return Promise.all(
    files.map((file) =>
      conversionService.createConversion(userId, file.name, file.size).then(
        (record) => record.id,
        (err) => {
          console.error('[history] could not create record for', file.name, err)
          return null
        }
      )
    )
  )
}

/** Marks the records of a conversion that failed. */
export function failHistory(ids: (string | null)[]): Promise<void> {
  return Promise.all(
    ids.map((id) => (id ? conversionService.updateConversionStatus(id, 'failed').catch(() => undefined) : undefined))
  ).then(() => undefined)
}

/**
 * After a conversion succeeded: stores each output in R2 and marks its record
 * completed (creating the record now if that failed before). Call it without
 * awaiting, once the download button is showing. If anything can't be saved,
 * the record is still completed (without a stored file) and one warning shows.
 */
export async function saveHistory(
  userId: string,
  ids: (string | null)[],
  files: HistoryFile[],
  outputs: HistoryOutput[],
  onDone?: () => void
): Promise<void> {
  let problems = 0
  await Promise.all(
    outputs.map(async (output, i) => {
      let id = ids[i] ?? null
      if (!id && files[i]) {
        id = await conversionService.createConversion(userId, files[i].name, files[i].size).then(
          (record) => record.id,
          () => null
        )
      }

      let stored: { key: string; url: string; expiresAt: string } | null = null
      try {
        stored = await r2Service.uploadFile(output.blob, output.outputName)
      } catch (err) {
        problems++
        console.error('[history] could not store', output.outputName, err)
      }

      if (!id) {
        problems++
        return
      }
      await conversionService
        .updateConversionStatus(id, 'completed', stored ? { outputUrl: stored.url, r2Key: stored.key, expiresAt: stored.expiresAt } : {})
        .catch((err) => {
          problems++
          console.error('[history] could not update record', id, err)
        })
    })
  )
  // Records of files that produced no output (none expected) are closed too.
  for (let i = outputs.length; i < ids.length; i++) {
    const id = ids[i]
    if (id) await conversionService.updateConversionStatus(id, 'completed').catch(() => undefined)
  }

  if (problems) {
    toast("Your file is ready, but we couldn't save a copy to your conversion history.", { icon: '⚠️', duration: 6000 })
  }
  onDone?.()
}
