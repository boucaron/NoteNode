import axios from 'axios'
import { NoteNode } from '../models/NoteNode'

export class NodeService {


   static async createNode(node: NoteNode) {
    const res = await axios.post('/api/notenodes', node)
    return res.data
  }


}