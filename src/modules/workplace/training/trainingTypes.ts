import type { MyTrainingQuery, TrainingAdministrationQuery } from '../../../api/training/graphql';

export type TrainingProgramme = TrainingAdministrationQuery['trainingProgrammes'][number];
export type TrainingAssignment = MyTrainingQuery['myTrainingAssignments'][number];
