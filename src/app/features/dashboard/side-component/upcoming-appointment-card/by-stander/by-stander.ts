import {
    Component,
    EventEmitter,
    Input,
    OnInit,
    Output,
    inject,
} from '@angular/core';

import {
    FormBuilder,
    FormGroup,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ToastrService } from 'ngx-toastr';
import { GHOService } from '../../../../../services/gho.service';
import { tags } from '../../../../../models/gho-model';

interface Country {
    CountryID: number;
    CountryName: string;
    CountryCode: string;
    MinLength: number;
    MaxLength: number;
}
@Component({
    selector: 'app-by-stander',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonModule,
        MatProgressSpinnerModule
    ],
    templateUrl: './by-stander.html',
    styleUrl: './by-stander.css'
})
export class ByStander implements OnInit {

    private fb = inject(FormBuilder);
    private srv = inject(GHOService);
    private toastr = inject(ToastrService);
    @Input() appointmentID: any;
    @Output() saved = new EventEmitter<any>();
    @Output() cancelled = new EventEmitter<void>();
    bystanderForm!: FormGroup;
    countries: Country[] = [];
    loadingCountries: boolean = false;
    addLoading: boolean = false;
    submitting: boolean = false;
    selectedCountry: Country | null = null;

    relationOptions = [
        { label: 'Father', value: 'father' },
        { label: 'Mother', value: 'mother' },
        { label: 'Sister', value: 'sister' },
        { label: 'Brother', value: 'brother' },
        { label: 'Spouse', value: 'spouse' },
        { label: 'Daughter', value: 'daughter' },
        { label: 'Son', value: 'son' },
        { label: 'Friend', value: 'friend' },
        { label: 'Relative', value: 'relative' }
    ];

    ngOnInit(): void {
        this.createForm();
        this.getCountryList();
    }

    createForm(): void {
        this.bystanderForm = this.fb.group({
            fullName: ['', Validators.required],
            countryId: ['', Validators.required],
            phoneNumber: [
                '',
                [
                    Validators.required,
                    Validators.pattern(/^[0-9]+$/),
                    Validators.minLength(7),
                    Validators.maxLength(15)
                ]
            ],
            relationship: ['', Validators.required]
        });
    }

    getCountryList(): void {
        this.loadingCountries = true;
        const tv: tags[] = [
            {
                T: 'c10',
                V: '99'
            }
        ];
        this.srv.getdata('lists', tv).subscribe({
            next: (r) => {
                this.countries = r.Data?.[0] ?? [];
                this.loadingCountries = false;
            },
            error: (err) => {
                console.error('Country API Error:', err);

                this.countries = [];
                this.loadingCountries = false;

                this.toastr.error('Failed to load countries');
            }
        });
    }

    onCountryChange(countryId: number): void {
        this.selectedCountry = this.countries.find(
            country => country.CountryID === countryId
        ) ?? null;
        const phoneControl = this.bystanderForm.get('phoneNumber');
        if (!phoneControl || !this.selectedCountry) {
            return;
        }
        phoneControl.setValidators([
            Validators.required,
            Validators.pattern(/^[0-9]+$/),
            Validators.minLength(this.selectedCountry.MinLength),
            Validators.maxLength(this.selectedCountry.MaxLength)
        ]);
        phoneControl.updateValueAndValidity();
    }

    cancel(): void {
        this.cancelled.emit();
    }

    submit(): void {
        if (this.bystanderForm.invalid) {
            this.bystanderForm.markAllAsTouched();
            return;
        }
        if (this.submitting) return;
        const formValue = this.bystanderForm.value;
        this.submitting = true;
        const tv: tags[] = [
            { T: 'dk1', V: this.appointmentID },
            { T: 'c1', V: formValue.fullName.trim() },
            { T: 'c2', V: formValue.phoneNumber },
            { T: 'c3', V: formValue.relationship },
            { T: 'c4', V: formValue.countryId },
            { T: 'c10', V: '1' }
        ];
        this.srv.getdata('bystander', tv).subscribe({
            next: (r) => {
                this.submitting = false;

                if (r?.Status === 1) {
                    this.toastr.success('Bystander added successfully');
                    this.saved.emit(r.Data);
                } else {
                    this.toastr.error(r?.Error || 'Failed to add bystander');
                }
            },
            error: (err) => {
                console.error('Bystander API Error:', err);
                this.submitting = false;
                this.toastr.error('Failed to add bystander');
            }
        });
    }
}
