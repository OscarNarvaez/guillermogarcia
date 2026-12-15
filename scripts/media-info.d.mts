export interface Mp4Track {
  handler: string
  codec: string
  width: number
  height: number
}

export interface Mp4Info {
  duration: number
  tracks: Mp4Track[]
  faststart: boolean
}

export declare function mp4Info(buffer: Buffer): Mp4Info

export declare function webpSize(buffer: Buffer): { width: number; height: number } | null
