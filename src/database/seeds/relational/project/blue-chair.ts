import data from '../../../../../shared/stories/blue-chair.json' with { type: 'json' }
import { scene } from '../../../../../shared/document.js'
import { perspectives, type StudioDoc } from '../../../../../shared/model.js'
import { valid } from '../../../../../shared/schema.js'
import { validate } from '../../../../../shared/branches.js'

type Line = { who: number; text: string }
const lines = (rows: Line[]) => rows.map(({who,text}): [number,string] => [who,text])

// Convert the two legacy tracks to the same editable chapter format as the other stories.
export function blueChair(): StudioDoc {
  const pair = [[0,25,94],[1,75,94]]
  const chapters = data.chapters.map((_,i) => ({start:i*10+1,minh:i*10+2,an:i*10+6}))
  const scenes: StudioDoc['scenes'] = []
  const end = chapters.length*10+1
  for (const [i,c] of data.chapters.entries()) {
    const part = chapters[i]
    const bg = c.opening[0].bg
    scenes.push(scene(part.start,c.title,'talk',bg,pair,lines(c.opening.flatMap(s => s.lines)),part.minh))
    for (const [who,role] of perspectives.entries()) {
      const path = c[role]
      const choice = scene(part[role],c.choiceTitle,'choice',c.opening.at(-1)!.bg,pair,[[who,path.thought]])
      choice.question = path.question
      scenes.push(choice)
      for (const [index,branch] of path.branches.entries()) {
        const id = part[role]+1+index
        const replies = lines(branch.lines)
        if (i === chapters.length-1) replies.push(...lines(data.closing.lines))
        replies.push([0,branch.thoughts.minh],[1,branch.thoughts.an],[-1,branch.transition])
        scenes.push(scene(id,branch.title,'effect',branch.bg,pair,replies,chapters[i+1]?.start ?? end+who))
        choice.options.push({text:branch.answer,to:id})
      }
    }
  }
  for (const [i,key] of perspectives.entries()) {
    scenes.push(scene(end+i,data.endings[0].title,'end',data.closing.bg,pair,[[-1,data.endings[0][key]]]))
  }
  const doc = {title:data.title,guide:data.guide,scenes,chapters}
  const errors = validate(doc)
  if (!valid(doc) || errors.length) throw Error('Mẫu Chiếc ghế xanh chưa hợp lệ. ' + JSON.stringify(errors))
  return doc
}
