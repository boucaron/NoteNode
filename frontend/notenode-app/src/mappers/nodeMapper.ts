import { QTreeNode } from 'quasar'
import { NoteNode } from '../models/NoteNode'

export function toTreeNode(node: NoteNode, parentId: string | null): QTreeNode {
  return {
    key: node.id,
    label: node.name,
    data: node,
    parentId,
    children: []
  }
}