import type { ColumnType } from '../interface'

export interface ColumnProps<RecordType> extends ColumnType<RecordType> {
}

export interface ColumnGroupProps<RecordType> extends Omit<ColumnType<RecordType>, 'children'> {
}
