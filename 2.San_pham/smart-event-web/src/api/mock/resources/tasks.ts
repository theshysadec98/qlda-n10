import type { Api } from '../../types'
import { withLatency } from '../delay'
import { mutate } from '../store'
import { copy, findById, matches, read, readById } from '../util'

export const tasks: Api['tasks'] = {
  list: (params) => read((db) => db.planTasks.filter((t) => matches(t, params))),
  get: (id) => readById((db) => db.planTasks, 'công việc', id),
  updateStatus: (id, status, actorId) =>
    withLatency(() =>
      copy(
        mutate({ actorId, action: 'Cập nhật trạng thái công việc', target: id }, (db) => {
          const task = findById(db.planTasks, 'công việc', id)
          task.status = status
          return task
        }),
      ),
    ),
}
