'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MessageSquare, Send } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { toast } from 'sonner'
import type { PtComment } from '@/types/database'

type Props = {
  shareLinkId: string
  sessionId: string
  canComment: boolean
  initialComments: PtComment[]
  authorName: string
}

export function PtCommentSection({ shareLinkId, sessionId, canComment, initialComments, authorName }: Props) {
  const supabase = createClient()
  const [comments, setComments] = useState(initialComments)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)

  async function sendComment() {
    if (!text.trim()) return
    setSending(true)
    const { data, error } = await supabase
      .from('pt_comments')
      .insert({
        share_link_id: shareLinkId,
        session_id: sessionId,
        comment: text.trim(),
        author_name: authorName,
      })
      .select()
      .single()

    if (error || !data) {
      toast.error('Errore nell\'invio del commento')
    } else {
      setComments(prev => [...prev, data])
      setText('')
      toast.success('Commento inviato!')
    }
    setSending(false)
  }

  return (
    <div className="border-t pt-2 mt-2">
      <button
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setOpen(!open)}
      >
        <MessageSquare className="h-3.5 w-3.5" />
        {comments.length > 0 ? `${comments.length} commento/i PT` : 'Aggiungi commento PT'}
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          {comments.map(c => (
            <div key={c.id} className="bg-muted rounded-lg px-3 py-2">
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-xs font-medium">{c.author_name}</span>
                <span className="text-xs text-muted-foreground">
                  {format(parseISO(c.created_at), "d MMM, HH:mm", { locale: it })}
                </span>
              </div>
              <p className="text-sm">{c.comment}</p>
            </div>
          ))}

          {canComment && (
            <div className="flex gap-2">
              <Textarea
                placeholder="Scrivi un commento..."
                value={text}
                onChange={e => setText(e.target.value)}
                rows={2}
                className="text-sm"
              />
              <Button
                size="icon"
                onClick={sendComment}
                disabled={sending || !text.trim()}
                className="shrink-0 self-end"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
