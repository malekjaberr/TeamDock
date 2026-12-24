import { isArabic, isolate } from './i18n';

/**
 * The API answers in English and stores notifications as finished sentences, so Arabic is matched
 * here. Each * stands for a name or number. An unknown sentence is shown as it came.
 */
const messages: [string, string][] = [
  // Notifications
  ['* assigned you "*".', 'أسند إليك {0} المهمة «{1}».'],
  ['* moved "*" to In progress.', 'نقل {0} المهمة «{1}» إلى قيد التنفيذ.'],
  ['* moved "*" to Todo.', 'نقل {0} المهمة «{1}» إلى للتنفيذ.'],
  ['* moved "*" to Done.', 'نقل {0} المهمة «{1}» إلى منجزة.'],
  ['* mentioned you in "*".', 'أشار إليك {0} في «{1}».'],
  ['* commented on "*".', 'علّق {0} على «{1}».'],
  ['* invited you to join "*".', 'دعاك {0} للانضمام إلى «{1}».'],
  ['* accepted your invitation to "*".', 'قبل {0} دعوتك إلى «{1}».'],
  ['* declined your invitation to "*".', 'رفض {0} دعوتك إلى «{1}».'],
  ['* made you the owner of "*".', 'نقل إليك {0} ملكية «{1}».'],

  // Connection and session
  ['Cannot reach the server. Check your connection.', 'تعذّر الاتصال بالخادم. تحقق من اتصالك.'],
  ['The requested resource was not found.', 'العنصر المطلوب غير موجود.'],
  ['Too many requests. Please wait a moment.', 'طلبات كثيرة. انتظر قليلاً.'],
  ['The server had a problem. Please try again.', 'حدثت مشكلة في الخادم. أعد المحاولة.'],
  ['An unexpected error occurred.', 'حدث خطأ غير متوقع. أعد المحاولة.'],
  ['Something went wrong.', 'حدث خطأ.'],
  ['Your session has ended. Sign in again.', 'انتهت جلستك. سجّل الدخول من جديد.'],
  ['Authentication is required.', 'سجّل الدخول أولاً.'],
  ['Workspace not found.', 'المساحة غير موجودة.'],
  ['Project not found.', 'المشروع غير موجود.'],
  ['Task not found.', 'المهمة غير موجودة.'],
  ['Comment not found.', 'التعليق غير موجود.'],
  ['Label not found.', 'الوسم غير موجود.'],
  ['File not found.', 'الملف غير موجود.'],
  ['Folder not found.', 'المجلد غير موجود.'],
  ['Parent folder not found.', 'المجلد الأعلى غير موجود.'],
  ['Checklist item not found.', 'البند غير موجود.'],
  ['Member not found.', 'العضو غير موجود.'],
  ['User not found.', 'المستخدم غير موجود.'],
  ['Invitation not found.', 'الدعوة غير موجودة.'],
  ['Someone else changed this at the same time. Reload and try again.', 'عدّل شخص آخر هذا العنصر في الوقت نفسه. أعد التحميل ثم حاول.'],
  ['Something this depends on was just deleted. Reload and try again.', 'حُذف للتو عنصر يعتمد عليه هذا. أعد التحميل ثم حاول.'],
  ['The resource already exists.', 'هذا العنصر موجود مسبقاً.'],

  // Accounts
  ['Invalid email or password.', 'البريد أو كلمة المرور غير صحيحة.'],
  ['Account is temporarily locked. Try again later.', 'الحساب مقفل مؤقتاً. حاول لاحقاً.'],
  ["Username '*' is already taken.*", 'يوجد حساب بهذا البريد.'],
  ["Email '*' is already taken.", 'يوجد حساب بهذا البريد.'],
  ['The current password is incorrect.', 'كلمة المرور الحالية غير صحيحة.'],
  ['The new password must be different from the current one.', 'يجب أن تختلف كلمة المرور الجديدة عن الحالية.'],
  ['This link is invalid or has expired. Request a new one.', 'الرابط غير صالح أو انتهت مدته. اطلب رابطاً جديداً.'],
  ['This server is not set up to send email, so passwords cannot be reset here.', 'لا يرسل هذا الخادم بريداً، لذلك لا يمكن إعادة تعيين كلمة المرور هنا.'],
  ['This server is not set up to send email.', 'لا يرسل هذا الخادم بريداً.'],
  ['Your email is already verified.', 'بريدك موثّق مسبقاً.'],

  ['The password could not be changed. Try again.', 'تعذّر تغيير كلمة المرور. أعد المحاولة.'],
  ['The email could not be verified. Try again.', 'تعذّر التحقق من البريد. أعد المحاولة.'],

  // Fields
  ['Due date must be in the future.', 'يجب أن يكون موعد التسليم في المستقبل.'],
  ['Deadline must be in the future.', 'يجب أن يكون الموعد النهائي في المستقبل.'],
  ['Type at least 2 characters.', 'اكتب حرفين على الأقل.'],
  ['Provide an email or choose a person.', 'اكتب بريداً أو اختر شخصاً.'],
  ["'*' must not be empty.", 'هذا الحقل مطلوب.'],
  ["'*' is not a valid email address.", 'البريد الإلكتروني غير صالح.'],
  ["The length of '*' must be * characters or fewer. You entered * characters.", 'الحد الأقصى {1} حرفاً، وكتبت {2}.'],
  ['The name cannot contain slashes.', 'لا يمكن أن يحتوي الاسم على شرطة مائلة.'],

  // Workspaces and invitations
  ['Archived workspaces cannot be modified.', 'لا يمكن تعديل مساحة مؤرشفة.'],
  ['Archived workspaces cannot receive new projects.', 'لا يمكن إضافة مشاريع إلى مساحة مؤرشفة.'],
  ['Archived workspaces cannot receive new tasks.', 'لا يمكن إضافة مهام إلى مساحة مؤرشفة.'],
  ['Archived projects cannot be modified.', 'لا يمكن تعديل مشروع مؤرشف.'],
  ['Archived projects cannot receive new tasks.', 'لا يمكن إضافة مهام إلى مشروع مؤرشف.'],
  ['Workspace is already archived.', 'المساحة مؤرشفة مسبقاً.'],
  ['Workspace is not archived.', 'المساحة غير مؤرشفة.'],
  ['Project is already archived.', 'المشروع مؤرشف مسبقاً.'],
  ['Project is not archived.', 'المشروع غير مؤرشف.'],
  ['Only the owner can transfer the ownership.', 'المالك وحده يستطيع نقل الملكية.'],
  ['This member already owns the workspace.', 'هذا العضو هو مالك المساحة.'],
  ['The workspace owner cannot be removed.', 'لا يمكن إزالة مالك المساحة.'],
  ['This invitation has already been answered.', 'تم الرد على هذه الدعوة.'],
  ['This invitation is no longer open.', 'لم تعد هذه الدعوة مفتوحة.'],
  ['This invitation has expired. Ask for a new one.', 'انتهت هذه الدعوة. اطلب دعوة جديدة.'],
  ['You can send at most * invitations a day. Try again tomorrow.', 'الحد الأقصى {0} دعوة في اليوم. حاول غداً.'],
  ['One of the labels does not exist in this workspace.', 'أحد الوسوم غير موجود في هذه المساحة.'],
  ['Only the workspace owner can perform this action.', 'هذا الإجراء لمالك المساحة فقط.'],
  ['Transfer the ownership to another member before leaving.', 'انقل الملكية إلى عضو آخر قبل المغادرة.'],
  ['This person is already a member of the workspace.', 'هذا الشخص عضو في المساحة.'],
  ['An invitation for this person is already waiting for an answer.', 'توجد دعوة لهذا الشخص بانتظار الرد.'],
  ['A workspace can have at most * open invitations.', 'الحد الأقصى {0} دعوة مفتوحة للمساحة.'],
  ['Invitation not found. It may have expired or been withdrawn.', 'الدعوة غير موجودة. ربما انتهت أو سُحبت.'],
  ['You are already a member of this workspace.', 'أنت عضو في هذه المساحة.'],
  ['A label with this name already exists.', 'يوجد وسم بهذا الاسم.'],
  ['A workspace can have at most * labels.', 'الحد الأقصى {0} وسماً للمساحة.'],
  ['Restore the workspace before restoring its projects.', 'استعد المساحة قبل استعادة مشاريعها.'],

  // Tasks
  ['Complete every step of the roadmap before marking the task as done.', 'أنهِ كل خطوات خارطة الطريق قبل إنجاز المهمة.'],
  ['Complete all sub-steps first.', 'أنهِ الخطوات الفرعية أولاً.'],
  ['Complete the previous steps first.', 'أنهِ الخطوات السابقة أولاً.'],
  ['Reopen the steps that come after this one first.', 'أعد فتح الخطوات اللاحقة أولاً.'],
  ['The task is done. Reopen it to change its roadmap.', 'المهمة منجزة. أعد فتحها لتعديل خارطة طريقها.'],
  ['A roadmap can have at most * steps.', 'الحد الأقصى {0} خطوة في خارطة الطريق.'],
  ['A roadmap can be at most * levels deep.', 'الحد الأقصى {0} مستويات في خارطة الطريق.'],
  ['A checklist can have at most * items.', 'الحد الأقصى {0} بنداً في قائمة الفحص.'],
  ['A task can have at most * labels.', 'الحد الأقصى {0} وسوم للمهمة.'],
  ['Assignee must be a member of the workspace.', 'يجب أن يكون المسؤول عضواً في المساحة.'],
  ['Only members of the workspace can be mentioned.', 'لا يمكن الإشارة إلا إلى أعضاء المساحة.'],

  ['A completed step cannot receive new sub-steps. Reopen it first.', 'لا يمكن إضافة خطوات تحت خطوة منجزة. أعد فتحها أولاً.'],
  ['This step is already completed.', 'هذه الخطوة منجزة.'],
  ['This step is not completed.', 'هذه الخطوة غير منجزة.'],
  ['Steps with completed work cannot be reordered.', 'لا يمكن نقل خطوات أُنجز جزء منها.'],
  ['Steps with completed work cannot be deleted. Reopen them first.', 'لا يمكن حذف خطوات أُنجز جزء منها. أعد فتحها أولاً.'],
  ['This step is already first.', 'هذه هي الخطوة الأولى.'],
  ['This step is already last.', 'هذه هي الخطوة الأخيرة.'],
  ['The step does not belong to this plan.', 'هذه الخطوة لم تعد موجودة.'],
  ['A comment can mention at most * people.', 'يمكن الإشارة إلى {0} شخصاً على الأكثر في التعليق.'],
  ['Only the author can edit this comment.', 'كاتب التعليق وحده يستطيع تعديله.'],
  ['Only the author or the workspace owner can delete this comment.', 'يحذف التعليق كاتبه أو مالك المساحة فقط.'],

  // Files
  ['A file can be at most * MB.', 'الحد الأقصى للملف {0} ميغابايت.'],
  ['The file needs a name.', 'يحتاج الملف إلى اسم.'],
  ['The file name can be at most * characters.', 'الحد الأقصى لاسم الملف {0} حرفاً.'],
  ['Only the person who uploaded the file or the workspace owner can delete it.', 'يحذف الملف من رفعه أو مالك المساحة فقط.'],
  ['Only the workspace owner can delete a folder that is not empty.', 'مالك المساحة وحده يستطيع حذف مجلد غير فارغ.'],
  ['A project can have at most * folders.', 'الحد الأقصى {0} مجلداً للمشروع.'],
  ['This file type is not allowed. Allowed: *.', 'نوع الملف غير مسموح. المسموح: {0}.'],
  ['The file content does not match its extension.', 'محتوى الملف لا يطابق امتداده.'],
  ['The file is empty.', 'الملف فارغ.'],
  ['The file extension cannot be changed.', 'لا يمكن تغيير امتداد الملف.'],
  ['The workspace has no storage left. Delete some files first.', 'امتلأت سعة المساحة. احذف بعض الملفات أولاً.'],
  ['The server has no storage left for files.', 'امتلأت سعة الخادم للملفات.'],
  ['A folder with this name already exists here.', 'يوجد مجلد بهذا الاسم هنا.'],
  ['A folder cannot be moved into itself.', 'لا يمكن نقل المجلد إلى داخله.'],
  ['Folders can be at most * levels deep.', 'الحد الأقصى {0} مستويات للمجلدات.'],
];

const patterns = messages.map(([en, ar]) => ({
  match: new RegExp(`^${en.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '(.*?)')}$`, 's'),
  ar,
}));

export function translateServer(text: string): string {
  if (!isArabic) return text;
  for (const { match, ar } of patterns) {
    const found = match.exec(text);
    if (found) return ar.replace(/\{(\d)\}/g, (_, i) => isolate(found[Number(i) + 1]));
  }
  return text;
}
